import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, photo, test } from './quark';

const PDF = { name: 'unit-3-notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') };

const openSaved = async (page: Page, name: string) => {
  await page.getByRole('region', { name: 'Saved work' }).getByRole('button', { name }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
};
const save = async (page: Page, files: Parameters<ReturnType<Page['getByLabel']>['setInputFiles']>[0]) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  await page.getByLabel('Choose files to save').setInputFiles(files);
};

test('notes are saved to a binder without using a check', async ({ page, student }) => {
  await page.getByRole('button', { name: /^English/ }).click();
  await page.getByRole('button', { name: 'Save English work' }).click();
  await expect(page.getByRole('combobox', { name: 'Binder' })).toHaveValue('english');
  await page.getByLabel('Choose files to save').setInputFiles([PDF, await photo(page)]);
  await page.getByLabel('Name (optional)').fill('Unit 3 notes');
  await page.getByRole('button', { name: 'Save to English' }).click();
  await expect(page.getByText('Saved to your English binder.')).toBeVisible();
  await openSaved(page, 'Unit 3 notes');
  await expect(page.getByRole('img', { name: 'Unit 3 notes, page 2' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download', exact: true })).toHaveAttribute('download', 'unit-3-notes.pdf');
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
  await openSaved(page, 'unit-3-notes');
});

test('saved work can be renamed, moved and deleted', async ({ page, student }) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  await page.getByLabel('Choose files to save').setInputFiles(PDF);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await openSaved(page, 'unit-3-notes');
  await page.getByLabel('Name', { exact: true }).fill('Lab report');
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByRole('heading', { name: 'Lab report' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Binder' }).selectOption('english');
  await expect(page.getByRole('button', { name: 'Back to English binder' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete this' }).click();
  await page.getByRole('button', { name: 'Delete it' }).click();
  await expect(page.getByText('Nothing in here yet.')).toBeVisible();
});

test('a saved photo can be checked later, and stays saved', async ({ page, student }) => {
  await page.getByRole('button', { name: 'Save without checking' }).click();
  await page.getByLabel('Choose files to save').setInputFiles(await photo(page));
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await page.getByRole('region', { name: 'Saved work' }).getByRole('button').first().click();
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

test('the student picks how long a file is kept, and can change it', async ({ page, student }) => {
  await student.home();
  await save(page, PDF);
  await page.getByLabel('Keep it for').selectOption({ label: '90 days' });
  await expect(page.getByText(/^Quark deletes it on /)).toBeVisible();
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await expect(page.getByText(/Saved to your Math binder\. Quark deletes it on /)).toBeVisible();
  await openSaved(page, 'unit-3-notes');
  await expect(page.getByText(/Deleted on /)).toBeVisible();
  await page.getByLabel('Keep it for').selectOption({ label: 'Until I delete it' });
  await expect(page.getByText(/Deleted on /)).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'unit-3-notes' })).toBeVisible();
  await expect(page.getByText(/Deleted on /)).toBeHidden();
});

test('the name blur is on until it is turned off', async ({ page, student }) => {
  await student.home();
  await save(page, await photo(page));
  const blur = page.getByRole('checkbox', { name: 'Blur names in photos' });
  await expect(blur).toBeChecked();
  await blur.uncheck();
  // The browser doesn't show a request body that has files in it, so note what goes into the form.
  await page.evaluate(() => {
    const set = FormData.prototype.set;
    FormData.prototype.set = function (this: FormData, ...a: Parameters<typeof set>) {
      if (a[0] === 'blurNames') document.body.dataset.blur = String(a[1]);
      set.apply(this, a);
    } as typeof set;
  });
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await expect(page.getByText('Saved to your Math binder.')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-blur', 'false');
});

test('pages are downloaded as copies: one as a file, several as a zip', async ({ page, student }) => {
  await student.uploadedDiagnosis(await photo(page));
  await student.home();
  await save(page, [PDF, { ...PDF, buffer: Buffer.from('%PDF-1.4 second') }]);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await page.getByRole('button', { name: 'Download pages' }).click();
  await page.getByRole('region', { name: 'Checked work' }).getByRole('checkbox').check();
  let got = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download 1 page' }).click();
  expect((await got).suggestedFilename()).toMatch(/\.jpg$/);
  await expect(page.getByText('The originals are still in your binder.')).toBeVisible();

  await page.getByRole('button', { name: 'Download pages' }).click();
  await page.getByRole('button', { name: 'Tick all' }).click();
  got = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download 2 pages' }).click();
  const zip = await got;
  expect(zip.suggestedFilename()).toBe('Math binder.zip');
  const data = readFileSync(await zip.path());
  expect(data.readUInt32LE(data.length - 22)).toBe(0x06054b50);
  expect(data.readUInt16LE(data.length - 12)).toBe(3);
  expect(data.includes('unit-3-notes (2).pdf')).toBe(true);
  await expect(page.getByRole('region', { name: 'Saved work' }).getByRole('listitem')).toHaveCount(1);
});

test('the rings close and the cover is gone after a page goes in', async ({ page, student }) => {
  await student.home();
  await save(page, PDF);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await expect(page.locator('.qs-binder__cover')).toBeAttached();
  await expect(page.locator('.qs-binder__cover')).toHaveCount(0);
  await expect(page.locator('.qs-moving')).toBeHidden();
  await openSaved(page, 'unit-3-notes');
});

test('with reduced motion the binder is simply open', async ({ page, student }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await student.home();
  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.locator('.qs-binder__cover')).toBeHidden();
  await expect(page.getByText('What keeps coming up')).toBeVisible();
});

test('a page sliding onto the rings never makes the screen scroll sideways', async ({ page, student }) => {
  await student.home();
  await save(page, PDF);
  await page.getByRole('button', { name: 'Save to Math' }).click();
  await expect(page.locator('.qs-moving')).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
