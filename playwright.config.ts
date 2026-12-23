import { defineConfig, devices } from '@playwright/test';

// Browser tests: the built site and the real API code, with a fake grader. See docs/TESTING.md.
const SITE = 'http://localhost:4680';
const API = 'http://localhost:4681';
const python = process.env.PYTHON ?? (process.platform === 'win32' ? 'py -3.12' : 'python3');

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : [['list']],
  expect: { timeout: 10_000 },
  use: { baseURL: SITE, actionTimeout: 10_000, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    { command: `${python} e2e/api.py 4681 ${SITE}`, url: `${API}/health`, timeout: 60_000 },
    { command: `node e2e/site.mjs 4680 ${API}`, url: SITE, timeout: 300_000 },
  ],
});
