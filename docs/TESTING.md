# Tests

Every pull request into `main` runs two checks (`.github/workflows/checks.yml`). Neither deploys anything or uses a secret.

| Check | What it covers |
|---|---|
| Backend tests | `backend/tests` |
| Site build and browser tests | Type check, production build, then `e2e/` on a laptop and a phone screen |

The deploy (`deploy/cloudbuild.yaml`) still runs the backend tests again after a merge.

## Browser tests

They open the built site in Chromium and use the real API code. Google is replaced: data is kept in memory, sign-in needs no password, and a fake grader answers (`e2e/api.py`). So they cost nothing, and they do **not** check how well Gemini reads a real photo. `backend/ai_eval` is for that.

Run them:

```
npm install
npx playwright install chromium
pip install -r backend/requirements.txt
npm run test:e2e
```

- On Windows they use `py -3.12`. Set `PYTHON` to use another one.
- `E2E_REUSE_BUILD=1` skips the site build when only tests or the API changed.
- `npx playwright test --ui` shows each step.
- When a check fails on GitHub, download `browser-test-report` from the run. It has screenshots and a trace.

`e2e/site.mjs` moves its build to `e2e/.site`, because that build signs anyone in and must never be deployed from `out/`.

## Adding a browser test

Start from `e2e/uploads.spec.ts`. The `student` fixture is a new, signed-in Free student. `photo(page, outcome)` makes a page the fake grader marks as `graded`, `no-work`, `fails-once`, `english` (Quark works out the subject) or `no-subject` (it asks).

## Not covered

Real sign-in (sign-up, the age question and parent approval are covered with test sign-in), payments, Classroom, phone QR uploads, slides and textbook uploads, and the parent and teacher dashboards.
