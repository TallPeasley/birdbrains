# Quark web (formerly BirdBrains)

The app shows the name **Quark** to people. Since 2026-12-09 everything runs in the GCP/Firebase project `boson-quark` and the API service is `quark-api` (the old project `birdbrain-514606` is a fallback copy). Other internal names keep the old one on purpose: the `birdbrains-api` service account, `birdbrains-*` secrets, the Python package `birdbrains`, Firestore collections and localStorage keys. The brand (name, logo, colours) comes from the Boson kit (`aero-kit/brands.json` on Maalik's PC, `node sync.mjs` writes `lib/boson/brands.ts`); app icons come from `node tools/make_pwa_icons.js`.

Next.js 15 (App Router) + React 19 + Tailwind CSS 3 frontend built from the BirdBrains UI/UX spec, plus a Python backend in [`backend/`](backend/README.md). Team roles, branch rules and the API contract: [`docs/TEAM.md`](docs/TEAM.md).

With no environment variables set the site runs on demo data from `mocks/birdBrainsMockData.json`. Set `NEXT_PUBLIC_API_URL` (see `.env.example`) and it switches to real sign-in, real uploads and live dashboards.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Publish it

A merge to `main` that touches the API or the site publishes https://quark.study by itself, through the Cloud Build trigger `quark-main` in `boson-quark`. So nothing is merged without Maalik's "go". Manual deploys, rollback and domains: [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Routes

| Route | What it is |
|---|---|
| `/` | Home: the open binder, what Quark does with a page, and questions |
| `/how-it-works` | Three steps, then the real student dashboard and the parent view with sample data |
| `/demo` | The student, parent, teacher and report dashboards with sample data |
| `/subjects`, `/families`, `/schools`, `/plans`, `/privacy`, `/faq`, `/report-bug` | The other public pages |
| `/signup`, `/dashboard`, `/account` | Sign up, log in, settings |
| `/student` | One screen with tabs: Home, Upload, Binders, Practice, Quirks. The open tab, binder and page are in the address |
| `/parent`, `/teacher`, `/reports` | Parent dashboard, teacher dashboard, reports |
| `/upload`, `/phone`, `/practice` | Upload page, phone camera page opened from the QR code, one-question-at-a-time practice |

## Layout

```
app/(site)/          public pages; app/(demo)/ the demo; app/(app)/ signed-in pages
app/site.css         Quark's look (rules in DESIGN.md)
components/site/     parts of the public pages
components/student/  tabs, binders, saving, diagnosis, practice, quirks
components/parent/, teacher/, reports/, account/, billing/   the other signed-in screens
lib/                 API client, session, plans, curricula, binders, FAQ text, sample data
backend/             Python API and AI pipeline (see backend/README.md)
e2e/                 browser tests (see docs/TESTING.md)
types/birdBrains.ts  types shared with the API
mocks/               sample data
```

## Sample mode and live mode

Without `NEXT_PUBLIC_API_URL` every screen shows sample data and nothing is sent. With it, people sign in with email, Google or Microsoft (Firebase Auth), photos go to the API, and dashboards show their own work. `/demo` and `/how-it-works` always use sample data.

## Known gaps

- Blur thresholds (`BLURRY_BELOW`, `EXCELLENT_ABOVE` in `lib/imageQuality.ts`) are first guesses and should be tuned on real phone photos.
- The parent payload only has a single EQAO level + confidence, so the Level 1–4 bars spread the remaining probability by distance from the forecast. The EWMA projection is also computed client-side from history.
