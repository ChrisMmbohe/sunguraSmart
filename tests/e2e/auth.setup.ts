import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { clerkSetup, clerk } from '@clerk/testing/playwright';
import { expect, test as setup } from '@playwright/test';
import { Breed } from '../../database/models/Breed_model';
import { Rabbit } from '../../database/models/Rabbit_model';
import { User } from '../../database/models/User.model';
import { createTenantFixtures } from '../database-test-helpers';
import { authStatePath } from './support/auth-state';
import { requireE2EEnvironment } from './support/e2e-config';

setup('authenticates the dedicated Clerk E2E user', async ({ page }) => {
  // 1. Give DB reset, index creation, cold route compilation, and Clerk auth enough time
  setup.setTimeout(90_000);

  await rm(authStatePath, { force: true });
  const { email, mongoUri } = requireE2EEnvironment();

  // 2. Fetch Clerk testing token (requires CLERK_PUBLISHABLE_KEY & CLERK_SECRET_KEY)
  await clerkSetup();

  // 3. Reset & seed database
  try {
    await mongoose.connect(mongoUri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10_000, // Fail fast instead of hanging 30s if Mongo is unreachable
    });
    await mongoose.connection.dropDatabase();
    await Promise.all([User.init(), Breed.init(), Rabbit.init()]);
    await createTenantFixtures();
  } finally {
    await mongoose.disconnect();
  }

  // 4. Load an unauthenticated page so Clerk initializes on `window`
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await clerk.loaded({ page });

  // 5. Use the validated `email` & `password` from requireE2EEnvironment()
  await clerk.signIn({ page, emailAddress: email });

  // 6. Verify the session through the application's protected-route middleware.
  // Do not rely on Clerk's browser internals for a login-state assertion.
  await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/onboarding\/?$/, { timeout: 15_000 });
  await expect(page.getByLabel('Farm or rabbitry name')).toBeVisible({ timeout: 15_000 });

  await mkdir(path.dirname(authStatePath), { recursive: true });
  await page.context().storageState({ path: authStatePath });
});