import { expect, test } from '@playwright/test';

test('Home makes one steady pitch and leads to the sample binders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The binder that builds itself. The solver that shows its work.');
  const paper = () => page.locator('.qs-hero').evaluate((e) => getComputedStyle(e).backgroundColor);
  const first = await paper();
  await expect(page.getByText('Quark’s solution')).toBeVisible();
  await expect(page.getByText('Ready tomorrow morning.')).toBeVisible();
  await expect(page.locator('.qs-build__auto p').last()).toHaveCSS('opacity', '1');
  expect(await paper()).toBe(first);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('link', { name: 'Open the sample binders' }).first().click();
  await expect(page).toHaveURL(/\/demo/);
});

test('with reduced motion the binder on Home is already filled in', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.qs-build__new')).toHaveCSS('opacity', '1', { timeout: 500 });
});
