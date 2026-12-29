import { randomUUID } from 'node:crypto';
import { test as base, expect, type Page } from '@playwright/test';

const API = 'http://localhost:4681';

/** What the fake grader does with a photo: the colour of its top-left corner (see api.py). */
const CORNER = { graded: 'white', 'no-work': 'rgb(230,30,30)', 'fails-once': 'rgb(30,30,230)', english: 'rgb(30,200,30)', 'no-subject': 'rgb(230,30,230)' } as const;
type Outcome = keyof typeof CORNER;
export interface Photo { name: string; mimeType: string; buffer: Buffer }

/** A sharp page of handwriting-sized maths. No two are the same picture. */
export async function photo(page: Page, outcome: Outcome = 'graded'): Promise<Photo> {
  const jpeg = await page.evaluate(({ corner, id }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1500;
    canvas.height = 1900;
    const c = canvas.getContext('2d')!;
    c.fillStyle = 'white';
    c.fillRect(0, 0, 1500, 1900);
    c.fillStyle = corner;
    c.fillRect(0, 0, 100, 100);
    c.fillStyle = '#1e286e';
    c.font = '70px serif';
    ['y = 2x² + 12x + 5', 'y = 2(x² + 6x) + 5', 'y = 2(x² + 6x + 9 - 9) + 5', 'y = 2(x + 3)² - 9 + 5', 'y = 2(x + 3)² - 4']
      .forEach((line, i) => c.fillText(line, 120, 300 + i * 260));
    c.font = '40px monospace';
    c.fillText(id, 120, 1800);
    return canvas.toDataURL('image/jpeg', 0.93).split(',')[1];
  }, { corner: CORNER[outcome], id: randomUUID() });
  return { name: 'page.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg, 'base64') };
}

export class Student {
  constructor(readonly page: Page, private readonly uid: string, private readonly studentId: string) {}

  tab = (name: string) => this.page.getByRole('tab', { name, exact: true });
  /** The heading of an open diagnosis. */
  get diagnosis() {
    return this.page.locator('#diagnosis-title');
  }

  async home() {
    await this.page.goto('/student');
    await expect(this.page.getByRole('heading', { name: 'Add your work' })).toBeVisible();
  }

  /** Pick a photo on the Home tab and send it. */
  async upload(file: Photo) {
    await this.page.getByLabel('Choose photos of your work').setInputFiles(file);
    await expect(this.tab('Upload')).toHaveAttribute('aria-selected', 'true');
    await this.page.getByRole('button', { name: 'Submit for diagnosis' }).click();
  }

  async uploadedDiagnosis(file: Photo) {
    await this.upload(file);
    await expect(this.diagnosis).toBeVisible();
  }

  async uploadsUsed(): Promise<number> {
    const r = await this.page.request.get(`${API}/students/${this.studentId}/usage`, { headers: { Authorization: `Bearer dev:${this.uid}` } });
    return (await r.json()).usedThisMonth;
  }
}

/** Each test gets its own new Free student, signed in. A script error on the page fails the test. */
export const test = base.extend<{ student: Student }>({
  student: async ({ page }, use) => {
    const uid = `e2e-${randomUUID()}`;
    const made = await page.request.post(`${API}/me`, {
      headers: { Authorization: `Bearer dev:${uid}` },
      data: { role: 'student', agreed: true, birthMonth: '2008-05', name: 'Sam Tester', course: 'MPM2D' },
    });
    expect(made.ok(), await made.text()).toBeTruthy();
    await page.addInitScript((id) => localStorage.setItem('birdbrains.devUid', id), uid);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const student = new Student(page, uid, (await made.json()).studentId);
    await student.home();
    await use(student);
    expect(errors).toEqual([]);
  },
});
export { expect };
