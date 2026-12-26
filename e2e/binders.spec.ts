import { expect, photo, test } from './quark';

test('work added from a binder is filed in that binder', async ({ page, student }) => {
  await page.getByRole('button', { name: /^English/ }).click();
  await expect(page.getByRole('heading', { name: 'English binder' })).toBeVisible();
  await expect(page.getByText('Nothing in here yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Check English work' }).click();
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  await page.locator('input[type=file]:not([capture])').first().setInputFiles(await photo(page));
  await page.getByRole('button', { name: 'Submit for diagnosis' }).click();
  await expect(student.diagnosis).toBeVisible();
  await page.getByRole('navigation', { name: 'Pages in your English binder' }).getByRole('button', { name: 'English binder' }).click();
  await expect(page.getByRole('region', { name: 'Checked work' }).getByRole('listitem')).toHaveCount(1);
  // It is in English only.
  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByText('Nothing in here yet.')).toBeVisible();
  // An upload started elsewhere leaves the subject to Quark.
  await page.getByRole('button', { name: 'Upload work' }).click();
  await expect(page.getByRole('radio', { name: 'Work it out for me' })).toBeChecked();
});

test('a repeated mistake is counted and links to its pages', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  const first = new URL(page.url()).searchParams.get('upload');
  await student.tab('Binders').click();
  await expect(page.getByText('Add one more checked page')).toBeVisible();
  await student.home();
  await student.uploadedDiagnosis(await photo(page));
  await student.tab('Binders').click();
  const patterns = page.getByRole('region', { name: 'What keeps coming up' });
  await expect(patterns.getByText('On 2 of your last 2 pages.').first()).toBeVisible();
  await patterns.getByRole('listitem').first().getByRole('button').nth(1).click();
  await expect(page).toHaveURL(new RegExp(`upload=${first}`));
  await expect(student.diagnosis).toBeVisible();
});

test('a finished worksheet is kept in the binder, and a reload keeps the binder open', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  await student.tab('Practice').click();
  await page.getByRole('button', { name: 'Make my worksheet now' }).click();
  await expect(page.getByRole('heading', { name: /Mastering Leading Coefficients/ }).first()).toBeVisible();
  await student.home();
  await page.getByRole('button', { name: /^Math/ }).click();
  const sheets = page.getByRole('region', { name: 'Practice worksheets' });
  await expect(sheets.getByRole('listitem')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Math binder' })).toBeVisible();
  await sheets.getByRole('button').click();
  await expect(student.tab('Practice')).toHaveAttribute('aria-selected', 'true');
});

test('a Science course keeps every science in the Science binder', async ({ page, student }) => {
  await page.getByRole('button', { name: /^Science/ }).click();
  await page.getByRole('button', { name: 'Check Science work' }).click();
  await page.locator('input[type=file]:not([capture])').first().setInputFiles(await photo(page));
  await page.getByRole('button', { name: 'Submit for diagnosis' }).click();
  await expect(student.diagnosis).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Pages in your Science binder' })).toBeVisible();
});
