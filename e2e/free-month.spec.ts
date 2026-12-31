import { randomUUID } from 'node:crypto';
import { expect, test as plain, type Page } from '@playwright/test';
import { test } from './quark';

const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

plain('a parent signs up from the link and the month starts', async ({ page }) => {
  await page.goto('/free-month?code=IGFREE');
  await expect(page.getByText('Your code works.')).toBeVisible();
  await expect(page.getByText(/own browser/)).toHaveCount(0);
  await fits(page);
  await page.getByRole('radio', { name: 'Parent' }).click();
  await page.getByLabel('Your name').fill('Pat Lee');
  await page.getByLabel('Email').fill(`pat-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('secret12');
  await page.getByRole('checkbox', { name: /Terms of Use/ }).check();
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your free month has started' })).toBeVisible();
  await fits(page);
  await page.goto('/account');
  await expect(page.getByText(/Your free month of Premium runs until/)).toBeVisible();
  await page.goto('/plans');
  await expect(page.getByText(/^Free until/)).toBeVisible();
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Add your child' })).toBeVisible();
});

test('someone already logged in chooses first, and gets one month only', async ({ student, page }) => {
  void student;
  await page.goto('/free-month?code=igfree');
  await expect(page.getByText('You are logged in as Sam Tester')).toBeVisible();
  await page.getByRole('button', { name: 'Start my free month' }).click();
  await expect(page.getByRole('heading', { name: 'Your free month has started' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your free month is running' })).toBeVisible();
  await page.getByRole('link', { name: 'Check my homework' }).click();
  await expect(page.getByRole('heading', { name: 'Add your work' })).toBeVisible();
});

plain('used-up, wrong and missing codes say so', async ({ page }) => {
  await page.goto('/free-month?code=GONE');
  await expect(page.getByRole('heading', { name: 'This code has run out' })).toBeVisible();
  await page.goto('/free-month');
  await page.getByLabel('Code from our post or message').fill('nope');
  await page.getByRole('button', { name: 'Use this code' }).click();
  await expect(page.getByText('We don’t know that code.')).toBeVisible();
  await page.getByLabel('Try another code').fill('igfree');
  await page.getByRole('button', { name: 'Use this code' }).click();
  await expect(page.getByText('Your code works.')).toBeVisible();
});

plain.describe('inside Instagram', () => {
  plain.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0' });
  plain('says that Google sign-in is blocked there', async ({ page }) => {
    await page.goto('/free-month?code=IGFREE');
    await expect(page.getByText(/You are in Instagram’s own browser/)).toBeVisible();
    await page.goto('/signup');
    await expect(page.getByText(/You are in Instagram’s own browser/)).toBeVisible();
  });
});

plain('the profile page leads to a free month while the code works, and always to a free account', async ({ page }) => {
  await page.goto('/links?code=IGFREE');
  await expect(page.getByRole('link', { name: 'Make a free account' })).toHaveAttribute('href', '/signup');
  await fits(page);
  await page.getByRole('link', { name: 'Get Premium free for a month' }).click();
  await expect(page.getByText('Your code works.')).toBeVisible();
  for (const address of ['/links?code=GONE', '/links']) {
    await page.goto(address);
    await expect(page.getByRole('link', { name: 'Get Premium free for a month' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Make a free account' })).toBeVisible();
  }
  for (const link of await page.getByRole('navigation', { name: 'More about Quark' }).getByRole('link').all())
    expect((await page.request.get((await link.getAttribute('href'))!)).ok()).toBeTruthy();
  await page.getByRole('link', { name: 'Make a free account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
});
