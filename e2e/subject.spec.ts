import { expect, photo, test } from './quark';

test('Quark works out the subject and files the page', async ({ page, student }) => {
  await student.upload(await photo(page, 'english'));
  await expect(page.getByText('This looks like English.')).toBeVisible();
  await expect(student.diagnosis).toBeVisible();
  await expect(page.getByText('Subject: English')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Pages in your English binder' })).toBeVisible();
});

test('a wrong subject can be changed without using another check', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  await expect(page.getByText('Subject: Math')).toBeVisible();
  const first = new URL(page.url()).searchParams.get('upload');
  await page.getByRole('button', { name: 'Change subject' }).click();
  await expect(page.getByRole('button', { name: 'Move and check again' })).toBeDisabled();
  await page.getByLabel('This page is').selectOption({ label: 'English' });
  await page.getByRole('button', { name: 'Move and check again' }).click();
  await expect(page.getByText('Subject: English')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('upload')).not.toBe(first);
  expect(await student.uploadsUsed()).toBe(1);
  await student.home();
  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByText('Nothing in here yet.')).toBeVisible();
});

test('a page Quark cannot place asks for the subject and keeps the photo', async ({ page, student }) => {
  await student.upload(await photo(page, 'no-subject'));
  await expect(page.getByRole('heading', { name: 'Which subject is this?' })).toBeVisible();
  await page.getByRole('button', { name: 'Pick the subject' }).click();
  await expect(page.getByRole('radio', { name: 'Work it out for me' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Submit for diagnosis' })).toBeDisabled();
  await page.getByText('English', { exact: true }).click();
  await page.getByRole('button', { name: 'Submit for diagnosis' }).click();
  await expect(page.getByText('Subject: English')).toBeVisible();
  expect(await student.uploadsUsed()).toBe(1);
});
