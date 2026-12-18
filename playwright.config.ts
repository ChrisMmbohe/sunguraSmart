import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import { authStatePath } from './tests/e2e/support/auth-state';

dotenv.config({ path: '.env.e2e.local', quiet: true });

const e2eMongoUri = process.env.PLAYWRIGHT_MONGODB_URI;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testMatch: '**/smoke.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'auth-setup',
      testMatch: '**/auth.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-authenticated',
      testMatch: '**/core-workflow.spec.ts',
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: authStatePath,
      },
    },
  ],
  webServer: {
    command: 'npm run start -- --hostname localhost --port 3000',
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      MONGODB_URI: e2eMongoUri ?? '',
      PLAYWRIGHT_CLERK_EMAIL: '',
      PLAYWRIGHT_MONGODB_URI: '',
    },
  },
});
