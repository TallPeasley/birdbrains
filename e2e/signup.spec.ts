import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const API = 'http://localhost:4681';
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Fills in the sign-up page. Leaves the box unticked. */
async function fill(page: Page, role: 'Student' | 'Parent' | 'Teacher', name: string, age?: string) {
  await page.goto('/signup');
  await page.getByRole('radio', { name: role }).click();
  if (age) await page.getByLabel('How old are you?').selectOption({ label: age });
  await page.getByLabel(age === '12 or younger' ? 'First name or nickname' : 'Your name').fill(name);
  await page.getByLabel('Email').fill(`${name.toLowerCase()}-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('a-test-password');
}
const join = (page: Page) => page.getByRole('button', { name: 'Sign up', exact: true }).click();

test('a student of 13 or more agrees to the terms and starts', async ({ page }) => {
  await fill(page, 'Student', 'Tess', '13 to 17');
  await join(page);
  await expect(page).toHaveURL(/\/signup/); // the box is not ticked yet
  await page.getByRole('checkbox', { name: /My parent or guardian and I agree/ }).check();
  await join(page);
  await expect(page.getByRole('heading', { name: 'Add your work' })).toBeVisible();
});

test('a student has to choose an age', async ({ page }) => {
  await fill(page, 'Student', 'Noah');
  await page.getByRole('checkbox').check();
  await join(page);
  await expect(page).toHaveURL(/\/signup/);
  await expect(page.getByLabel('How old are you?')).toBeFocused();
});

test('under 13, nothing opens until a parent approves', async ({ page, browser }) => {
  await fill(page, 'Student', 'Robin', '12 or younger');
  await expect(page.getByText('You’ll need a parent or guardian.')).toBeVisible();
  await page.getByRole('checkbox', { name: /My parent or guardian knows/ }).check();
  await join(page);
  const waiting = page.getByRole('heading', { name: 'Ask a parent or guardian' });
  await expect(waiting).toBeVisible();
  expect(await wide(page)).toBeLessThanOrEqual(0);
  for (const path of ['/upload', '/account', '/practice', '/student?tab=binders']) {
    await page.goto(path);
    await expect(waiting).toBeVisible();
  }
  await page.getByRole('button', { name: 'I’ve been approved' }).click();
  await expect(page.getByText('Not approved yet.')).toBeVisible();
  const code = (await page.locator('.font-mono').textContent())!.trim();

  const other = await browser.newContext({ baseURL: new URL(page.url()).origin });
  const parent = await other.newPage();
  await fill(parent, 'Parent', 'Pat');
  await expect(parent.getByLabel('How old are you?')).toHaveCount(0);
  await parent.getByRole('checkbox', { name: /I am 18 or older/ }).check();
  await join(parent);
  await parent.getByLabel('Link code').fill(code);
  await parent.getByRole('button', { name: 'Link', exact: true }).click();
  await expect(parent.getByLabel('Link code')).toBeVisible(); // not without the box
  await parent.getByRole('checkbox', { name: /I am this student’s parent or guardian/ }).check();
  await parent.getByRole('button', { name: 'Link', exact: true }).click();
  await expect(parent.getByRole('heading', { name: 'Nothing to show yet' })).toBeVisible();
  await other.close();

  await page.goto('/student');
  await expect(page.getByRole('heading', { name: 'Add your work' })).toBeVisible();
});

test('a waiting student can delete the account', async ({ page }) => {
  await fill(page, 'Student', 'Robin', '12 or younger');
  await page.getByRole('checkbox').check();
  await join(page);
  await expect(page.getByRole('heading', { name: 'Ask a parent or guardian' })).toBeVisible();
  const uid = await page.evaluate(() => localStorage.getItem('birdbrains.devUid'));
  await page.getByRole('button', { name: 'Delete this account' }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  const me = await page.request.get(`${API}/me`, { headers: { Authorization: `Bearer dev:${uid}` } });
  expect(me.status()).toBe(403);
});

test('the terms page opens from the footer and fits', async ({ page }) => {
  await page.goto('/privacy');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Use' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Students under 13/ })).toBeVisible();
  expect(await wide(page)).toBeLessThanOrEqual(0);
});
