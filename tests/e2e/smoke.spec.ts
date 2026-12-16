import { expect, test } from '@playwright/test';

test('loads the marketing page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Sungura|Rabbit|Smart/i);
  await expect(page.locator('body')).toBeVisible();
});

test('loads the sign-in page', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator('body')).toBeVisible();
});
