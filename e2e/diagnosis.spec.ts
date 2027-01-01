import { expect, photo, test } from './quark';

const API = 'http://localhost:4681';

test('diagnosis mode is closed to ordinary accounts', async ({ page, student }) => {
  await expect(student.tab('Home')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Diagnosis mode' })).toHaveCount(0);
  await page.goto('/diagnosis');
  await expect(page.getByText('isn’t open yet')).toBeVisible();
});

test('a testing account scores a page and compares it with their own scores', async ({ page, student }) => {
  const uid = await page.evaluate(() => localStorage.getItem('birdbrains.devUid'));
  const made = await page.request.post(`${API}/internal/testers`, { headers: { 'X-Batch-Token': 'e2e' }, data: { uid } });
  expect(made.ok()).toBeTruthy();
  await student.home();
  await page.getByRole('link', { name: 'Diagnosis mode' }).click();
  await page.getByLabel('Label').fill('Page 12');
  await page.getByLabel('Choose photos of the writing').setInputFiles(await photo(page));
  await page.getByRole('button', { name: 'Score this page' }).click();
  await expect(page.getByRole('heading', { name: 'Start with spelling' })).toBeVisible();
  await expect(page.getByText('Found 3 in 16.')).toBeVisible();

  await page.getByLabel('Your score for Letter shapes').selectOption('2');
  await page.getByLabel('Your score for Ideas in order').selectOption('3');
  await page.getByRole('button', { name: 'Save your scores' }).click();
  await expect(page.getByText('1 of 2')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

  await page.reload();
  await page.getByRole('button', { name: /Page 12/ }).click();
  await expect(page.getByLabel('Your score for Letter shapes')).toHaveValue('2');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, delete this page' }).click();
  await expect(page.getByRole('button', { name: /Page 12/ })).toHaveCount(0);
});
