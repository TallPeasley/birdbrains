import { expect, photo, test } from './quark';

const PDF = { name: 'unit-3-notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') };

test('notes are saved to a binder without using a check', async ({ page, student }) => {
  await page.getByRole('button', { name: /^English/ }).click();
  await page.getByRole('button', { name: 'Save English work' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('english');
  await page.getByLabel('Choose files to save').setInputFiles([PDF, await photo(page)]);
  await page.getByLabel('Name (optional)').fill('Unit 3 notes');
  await page.getByRole('button', { name: 'Save to English' }).click();
  await expect(page.getByRole('heading', { name: 'Unit 3 notes' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Unit 3 notes, page 2' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download' })).toHaveAttribute('download', 'unit-3-notes.pdf');
  expect(await student.uploadsUsed()).toBe(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Unit 3 notes' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to English binder' }).click();
  await expect(page.getByRole('region', { name: 'Saved work' }).getByRole('listitem')).toHaveCount(1);
});

test('saving still works when the month’s checks are used up', async ({ page, student }) => {
  await page.route('**/usage', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, json: { ...(await r.json()), usedThisMonth: 10, remaining: 0 } });
  });
  await student.home();
  await expect(page.getByText('You’ve used all 10 AI checks this month.')).toBeVisible();
  await page.getByRole('button', { name: 'Save work', exact: true }).click();
  await page.getByLabel('Choose files to save').setInputFiles(PDF);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await expect(page.getByRole('heading', { name: 'unit-3-notes' })).toBeVisible();
});

test('saved work can be renamed, moved and deleted', async ({ page, student }) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  await page.getByLabel('Choose files to save').setInputFiles(PDF);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Lab report');
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByRole('heading', { name: 'Lab report' })).toBeVisible();
  await page.getByRole('combobox').selectOption('english');
  await expect(page.getByRole('button', { name: 'Back to English binder' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete this' }).click();
  await page.getByRole('button', { name: 'Delete it' }).click();
  await expect(page.getByText('Nothing in here yet.')).toBeVisible();
});

test('a saved photo can be checked later, and stays saved', async ({ page, student }) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  await page.getByLabel('Choose files to save').setInputFiles(await photo(page));
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await page.getByRole('button', { name: 'Check this work' }).click();
  await page.getByRole('button', { name: 'Submit for diagnosis' }).click();
  await expect(student.diagnosis).toBeVisible();
  expect(await student.uploadsUsed()).toBe(1);
  await page.getByRole('button', { name: 'Back to Math binder' }).click();
  for (const name of ['Saved work', 'Checked work']) await expect(page.getByRole('region', { name }).getByRole('listitem')).toHaveCount(1);
});

test('a file Quark can’t keep is refused before it is sent', async ({ page, student }) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  expect(await student.uploadsUsed()).toBe(0);
  await page.getByLabel('Choose files to save').setInputFiles({ name: 'run.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') });
  await expect(page.getByRole('alert').filter({ hasText: 'run.exe can’t be saved' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save to Math' })).toBeDisabled();
});

test('the photo of a checked page can be deleted and the result stays', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  await page.getByRole('button', { name: 'Delete photo' }).click();
  await page.getByRole('button', { name: 'Delete it' }).click();
  await expect(page.getByText('This photo is no longer stored.')).toBeVisible();
  await page.reload();
  await expect(student.diagnosis).toBeVisible();
  await expect(page.getByText('This photo is no longer stored.')).toBeVisible();
});

test('the demo binder shows work from two grades', async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('button', { name: /^Math/ }).click();
  const saved = page.getByRole('region', { name: 'Saved work' }).getByRole('listitem');
  await expect(saved).toHaveCount(3);
  await page.getByRole('group', { name: 'Show work from' }).getByRole('button', { name: 'Grade 9' }).click();
  await expect(saved).toHaveCount(2);
});
