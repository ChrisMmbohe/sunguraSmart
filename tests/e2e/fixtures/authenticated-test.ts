import { clerk } from '@clerk/testing/playwright';
import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

interface AuthenticatedFixtures {
  authenticatedPage: Page;
}

export const test = base.extend<AuthenticatedFixtures>({
  authenticatedPage: async ({ page }, use) => {
    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/(onboarding|dashboard)\/?$/);
    await clerk.loaded({ page });
    // Playwright's fixture callback provides `use`; this is not a React hook.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },
});

export { expect };
