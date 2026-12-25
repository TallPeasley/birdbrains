import { expect, photo, test } from './quark';

test('an upload opens straight into its diagnosis', async ({ page, student }) => {
  await student.upload(await photo(page));
  await expect(student.tab('Binders')).toHaveAttribute('aria-selected', 'true');
  await expect(student.diagnosis).toBeVisible();
  await expect(page).toHaveURL(/tab=results&upload=grd_/);
  await expect(page.getByText('Just checked')).toBeVisible();
  await expect(page.getByRole('heading', { name: /went wrong|No mistakes found/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Score for each skill' }).getByRole('listitem')).not.toHaveCount(0);
  expect(await student.uploadsUsed()).toBe(1);
});

test('a page with no student work says so and is free', async ({ page, student }) => {
  const same = await photo(page, 'no-work');
  await student.upload(same);
  await expect(page.getByRole('heading', { name: 'No student work found' })).toBeVisible();
  expect(await student.uploadsUsed()).toBe(0);
  // The same photo is not refused as a duplicate.
  await student.home();
  await student.upload(same);
  await expect(page.getByRole('heading', { name: 'No student work found' })).toBeVisible();
});

test('Try again works after grading fails', async ({ page, student }) => {
  await student.upload(await photo(page, 'fails-once'));
  await expect(page.getByRole('heading', { name: 'That didn’t work' })).toBeVisible();
  expect(await student.uploadsUsed()).toBe(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(student.diagnosis).toBeVisible();
  expect(await student.uploadsUsed()).toBe(1);
});

test('a duplicate photo opens the earlier diagnosis', async ({ page, student }) => {
  const same = await photo(page);
  await student.uploadedDiagnosis(same);
  const first = new URL(page.url()).searchParams.get('upload');
  await student.home();
  await student.upload(same);
  await expect(page.getByRole('heading', { name: 'Same photo already uploaded' })).toBeVisible();
  await page.getByRole('button', { name: 'Open earlier diagnostic' }).click();
  await expect(student.diagnosis).toBeVisible();
  expect(new URL(page.url()).searchParams.get('upload')).toBe(first);
  expect(await student.uploadsUsed()).toBe(1);
});

test('past uploads open their own details, and Back returns', async ({ page, student }) => {
  const ids: (string | null)[] = [];
  for (let i = 0; i < 2; i++) {
    await student.home();
    await student.uploadedDiagnosis(await photo(page));
    ids.push(new URL(page.url()).searchParams.get('upload'));
  }
  await student.home();
  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByRole('heading', { name: 'Math binder' })).toBeVisible();
  // Newest first, so the second row is the first upload.
  await page.getByRole('region', { name: 'Checked work' }).getByRole('listitem').nth(1).getByRole('button').click();
  await expect(page).toHaveURL(new RegExp(`upload=${ids[0]}`));
  await expect(student.diagnosis).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Math binder' })).toBeVisible();
  await page.goBack();
  await expect(student.tab('Home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Upload your work' })).toBeVisible();
});

test('changing tabs while a page is checked keeps the upload going', async ({ page, student }) => {
  await student.upload(await photo(page));
  await expect(page.getByRole('heading', { name: 'Diagnosing your work…' })).toBeVisible();
  await student.tab('Home').click();
  await expect(page.getByText('Your upload is still being checked.')).toBeVisible();
  await expect(page.getByText('Your diagnosis is ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Open it' }).click();
  await expect(student.diagnosis).toBeVisible();
});
