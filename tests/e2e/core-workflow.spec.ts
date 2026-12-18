import mongoose from 'mongoose';
import { User } from '../../database/models/User.model';
import { expect, test } from './fixtures/authenticated-test';
import { requireE2EEnvironment } from './support/e2e-config';

const TEST_TAG = 'E2E-SS43-001';
const TEST_RABBIT_NAME = 'Stage Two E2E Rabbit';
const TEST_CAGE_LABEL = 'E2E-SS43-CAGE';
const TEST_FARM_NAME = 'SS-4.3 E2E Rabbitry';
const TEST_BREED_NAME = 'SS-4.3 E2E Breed';

async function expectOnboardingPersisted(clerkUserId: string): Promise<void> {
  const { mongoUri } = requireE2EEnvironment();
  await mongoose.connect(mongoUri, { bufferCommands: false });
  try {
    const user = await User.findOne({ clerkId: clerkUserId }).lean();
    expect(user).toMatchObject({
      farmName: TEST_FARM_NAME,
      location: 'Nairobi',
      currency: 'KES',
      onboardingCompleted: true,
    });
  } finally {
    await mongoose.disconnect();
  }
}

test('completes onboarding, rabbit registration, and cage assignment', async ({ authenticatedPage: page }) => {
  test.setTimeout(120_000);
  await expect(page).toHaveURL(/\/onboarding\/?$/);
  await expect(page.getByLabel('Farm or rabbitry name')).toBeVisible();
  const clerkUserId = await page.evaluate(() => window.Clerk?.user?.id);
  if (!clerkUserId) throw new Error('Clerk did not expose the authenticated E2E user.');

  await page.getByLabel('Farm or rabbitry name').fill(TEST_FARM_NAME);
  await page.getByLabel(/Location/).fill('Nairobi');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Save & add rabbits' }).click();

  await expect(page).toHaveURL(/\/rabbits/, { timeout: 30_000 });
  await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await expectOnboardingPersisted(clerkUserId);
  await page.goto('/rabbits', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Test Farm B Rabbit', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Add Rabbit' }).click();
  await page.getByRole('button', { name: 'Add rabbit', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Add rabbit' })).toBeVisible();

  await page.getByRole('button', { name: 'Add breed' }).click();
  const breedDialog = page.getByRole('dialog').last();
  await breedDialog.getByLabel('Breed name').fill(TEST_BREED_NAME);
  await breedDialog.getByRole('button', { name: 'Add breed', exact: true }).click();

  await page.getByRole('combobox').filter({ hasText: /select breed/i }).click();
  await page.getByRole('option', { name: TEST_BREED_NAME, exact: true }).click();
  await page.getByLabel('Tag number *').fill(TEST_TAG);
  await page.getByLabel('Name', { exact: true }).fill(TEST_RABBIT_NAME);

  const acquisitionTrigger = page.getByRole('combobox').filter({ hasText: /born on farm/i }).first();
  await acquisitionTrigger.click();
  await page.getByRole('option', { name: /purchased/i }).click();
  await page.getByLabel('Age (months)').fill('6');
  await page.getByLabel('Cost (KES)').fill('2500');
  await page.getByRole('button', { name: 'Add rabbit', exact: true }).click();

  await expect(page.getByText(TEST_RABBIT_NAME, { exact: true })).toBeVisible({ timeout: 30_000 });

  await page.getByText(TEST_RABBIT_NAME, { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(TEST_TAG);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByText(TEST_RABBIT_NAME, { exact: true })).toBeVisible();

  await page.goto('/cagecards', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Add a cage' }).click();
  await page.getByLabel('Label *').fill(TEST_CAGE_LABEL);
  await page.getByLabel('Capacity *').fill('1');
  await page.getByRole('button', { name: 'Add cage' }).click();
  await expect(page.getByText(TEST_CAGE_LABEL, { exact: true })).toBeVisible({ timeout: 30_000 });

  const cageCard = page.getByText(TEST_CAGE_LABEL, { exact: true }).locator('xpath=ancestor::article');
  await cageCard.getByRole('button', { name: /Assign a rabbit|View occupants/ }).click();
  const occupantsDialog = page.getByRole('dialog');
  await occupantsDialog.getByRole('combobox').click();
  await expect(page.getByRole('option', { name: /Test Farm B Rabbit/ })).toHaveCount(0);
  await page.getByRole('option', { name: new RegExp(TEST_RABBIT_NAME) }).click();
  await occupantsDialog.getByRole('button', { name: 'Assign' }).click();

  await expect(occupantsDialog).toContainText(TEST_RABBIT_NAME);
  await expect(occupantsDialog).toContainText('1/1 occupied');
  await expect(cageCard).toContainText('occupied');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(cageCard).toContainText('1');
  await expect(cageCard).toContainText('occupied');

  await page.goto('/rabbits', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(TEST_RABBIT_NAME, { exact: true })).toBeVisible();
  await expect(page.getByText(TEST_BREED_NAME)).toBeVisible();
});

test('keeps all core workflow routes reachable and exposes their primary actions', async ({ authenticatedPage: page }) => {
  test.setTimeout(120_000);
  const routes = [
    { path: '/dashboard', heading: /Dashboard|Overview/i },
    { path: '/rabbits', heading: /Rabbit/i },
    { path: '/breeding', heading: /Breeding/i },
    { path: '/litters', heading: /Litters|Kindling/i },
    { path: '/health', heading: /Health/i },
    { path: '/feeds', heading: /Feed/i },
    { path: '/finances', heading: /Finance/i },
    { path: '/schedule', heading: /Schedule/i },
    { path: '/reports', heading: /Report/i },
    { path: '/cagecards', heading: /Cage/i },
  ];

  for (const route of routes) {
    await page.goto(route.path, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(new RegExp(`${route.path}/?$`));
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  }

  await page.goto('/breeding', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Record mating' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/litters', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Record litter' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/health', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Log health record' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/feeds', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Add to feed records' }).click();
  await expect(page.getByRole('menu')).toContainText('New feed type');
  await page.keyboard.press('Escape');

  await page.goto('/finances', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Add transaction' }).click();
  await expect(page.getByRole('menu')).toContainText('Log a sale');
  await expect(page.getByRole('menu')).toContainText('Log an expense');
  await page.keyboard.press('Escape');

  await page.goto('/schedule', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Add to schedule' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page).toHaveURL(/\/schedule\/?$/);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
});
