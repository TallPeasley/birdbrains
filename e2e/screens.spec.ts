import { expect, photo, test } from './quark';
import type { Page } from '@playwright/test';

const TABS = ['Home', 'Upload', 'Binders', 'Practice', 'Quirks'];
const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('every tab opens and fits the screen width', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  for (const name of TABS) {
    await student.tab(name).click();
    await expect(student.tab(name)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).not.toBeEmpty();
    expect(await sidewaysScroll(page), `${name} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});

test('the demo dashboard opens without an account', async ({ page }) => {
  await page.goto('/demo');
  for (const name of TABS) await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Binders' }).click();
  await expect(page.getByRole('heading', { name: 'What keeps coming up' })).toBeVisible();
  await page.getByRole('region', { name: 'Checked work' }).getByRole('button').first().click();
  await expect(page.locator('#diagnosis-title')).toBeVisible();
});

test('how it works shows the real dashboard, then the parent view', async ({ page }) => {
  await page.goto('/how-it-works');
  const student = page.locator('#student-demo');
  for (const name of TABS) await expect(student.getByRole('tab', { name, exact: true })).toBeVisible();
  await student.getByRole('button', { name: 'Open the diagnosis' }).click();
  await expect(page.locator('#diagnosis-title')).toBeVisible();
  await student.getByRole('button', { name: 'Upload work' }).click();
  await expect(student.getByRole('tab', { name: 'Upload', exact: true })).toHaveAttribute('aria-selected', 'true');
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Parent view' }).click();
  await expect(page.locator('#parent-demo').getByText('Frustration & anxiety signals')).toBeVisible();
  await expect(page.locator('#parent-demo')).not.toContainText('2024');
  expect(new URL(page.url()).pathname).toBe('/how-it-works');
});

test('plans and questions only promise what exists', async ({ page }) => {
  await page.goto('/plans');
  await expect(page.locator('main')).not.toContainText('Chrome extension');
  await page.goto('/faq');
  await expect(page.locator('main')).not.toContainText('grades 3 to 12');
});

test('a signed-out visitor is asked to log in', async ({ page }) => {
  await page.goto('/student');
  await expect(page.getByText('Log in to see this dashboard')).toBeVisible();
});

for (const path of ['/', '/how-it-works', '/subjects', '/families', '/schools', '/plans', '/faq', '/privacy']) {
  test(`${path} loads`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
