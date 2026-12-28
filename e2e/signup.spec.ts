import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${name}-${test.info().project.name}.png`, fullPage: true });
};

test('a child under 13 is sent to a parent, who adds them', async ({ page }) => {
  const year = new Date().getFullYear();
  await page.goto('/signup');
  await page.getByLabel('Your name').fill('Mia');
  await page.getByLabel('Birth month').selectOption('01');
  await page.getByLabel('Birth year').selectOption(String(year - 9));
  await page.getByLabel('Email').fill(`kid-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('secret12');
  await shot(page, 'student');
  await page.getByRole('checkbox', { name: /Terms of Use/ }).check();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(page.getByText('You need a parent or guardian to set up Quark with you.')).toBeVisible();
  await expect(page.getByLabel('Birth year')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('birdbrains.devUid'))).toBeNull(); // no account was made
  await page.reload();
  await expect(page.getByText('You need a parent or guardian to set up Quark with you.')).toBeVisible(); // no second try
  await shot(page, 'notice');

  await page.getByRole('button', { name: 'I’m a parent or guardian' }).click();
  await page.getByLabel('Your name').fill('Pat Lee');
  await page.getByLabel('Email').fill(`pat-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('secret12');
  await page.getByRole('checkbox', { name: /Terms of Use/ }).check();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await page.goto('/parent');
  await page.getByLabel('Child’s first name or nickname').fill('Mia');
  await page.getByLabel('Area or curriculum').selectOption({ index: 1 });
  await page.getByLabel('Grade', { exact: true }).selectOption({ index: 3 });
  await shot(page, 'addchild');
  await page.getByRole('checkbox', { name: /I am this child’s parent/ }).check();
  await page.getByRole('button', { name: 'Add child' }).click();
  await expect(page.getByText('Nothing to show yet')).toBeVisible();

  await page.goto('/account');
  await expect(page.getByText('Mia', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await page.getByLabel('Grade', { exact: true }).first().selectOption({ index: 4 }); // the add form below has one too
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Change', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('a student of 13 or older signs up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Your name').fill('Teo');
  await page.getByLabel('Birth month').selectOption('05');
  await page.getByLabel('Birth year').selectOption(String(new Date().getFullYear() - 16));
  await page.getByLabel('Email').fill(`teo-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('secret12');
  await page.getByRole('checkbox', { name: /Terms of Use/ }).check();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('birdbrains.devUid'))).not.toBeNull();
  await expect(page.getByLabel('Birth year')).toHaveCount(0);
});

test('the full privacy policy is on the privacy page', async ({ page }) => {
  await page.goto('/privacy#policy');
  await expect(page.getByRole('heading', { name: 'Google Classroom and Google Drive data' })).toBeVisible();
  await expect(page.locator('#policy')).toContainText('including the Limited Use requirements');
  await expect(page.locator('#policy')).not.toContainText('**');
  await shot(page, 'policy');
});

test('nobody signs up without agreeing to the terms', async ({ page }) => {
  await page.goto('/signup');
  await page.getByRole('radio', { name: 'Parent' }).click();
  await page.getByLabel('Your name').fill('Pat Lee');
  await page.getByLabel('Email').fill(`pat-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('secret12');
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: /I am 18 or older/ })).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('birdbrains.devUid'))).toBeNull(); // no account was made
});

test('the terms open from the footer and fit the screen', async ({ page }) => {
  await page.goto('/privacy');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Use' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Children under 13' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/\*\*|\]\(|to add\]/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
