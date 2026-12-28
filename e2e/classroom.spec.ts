import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const API = 'http://localhost:4681';

test('a teacher imports a whole Google Classroom class, then its hand-ins', async ({ page }) => {
  const uid = `e2e-${randomUUID()}`;
  const headers = { Authorization: `Bearer dev:${uid}` };
  const admin = { 'X-Batch-Token': 'e2e' };
  const ok = async (r: Promise<import('@playwright/test').APIResponse>) => expect((await r).ok()).toBeTruthy();
  await ok(page.request.post(`${API}/me`, { headers, data: { role: 'teacher', agreed: true, name: 'Ms. Rivera' } }));
  await ok(page.request.post(`${API}/internal/users/${uid}/plan`, { headers: admin, data: { plan: 'max' } }));
  await ok(page.request.post(`${API}/classroom/beta`, { headers, data: { googleEmail: `${uid}@school.test` } }));
  await ok(page.request.post(`${API}/internal/classroom-beta`, { headers: admin, data: { uid, status: 'approved' } }));
  await page.addInitScript((id) => localStorage.setItem('birdbrains.devUid', id), uid);

  await page.goto('/teacher');
  await page.getByRole('button', { name: 'Connect Google Classroom' }).click();
  await expect(page.getByText('Google Classroom connected.')).toBeVisible();
  await page.getByRole('button', { name: 'Import MPM2D-01' }).click();

  const grades = page.getByRole('region', { name: 'Grades for MPM2D-01' });
  await expect(grades.getByRole('row')).toHaveCount(9); // eight students and the heading
  await expect(grades.getByRole('cell', { name: '15 / 20' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your students (8)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Update MPM2D-01' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  if (process.env.SHOT) await page.locator('section', { has: grades }).screenshot({ path: `${process.env.SHOT}-${test.info().project.name}.png` });

  await page.getByRole('button', { name: 'Import Submissions' }).click();
  await expect(page.getByText('Imported 6 · Skipped 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your students (8)' })).toBeVisible(); // nobody twice
  await expect(page.getByRole('button', { name: 'Grade 6 Imported' })).toBeVisible();

  await page.reload();
  await expect(grades.getByRole('row')).toHaveCount(9);
});
