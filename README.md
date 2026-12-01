# Quark web (formerly BirdBrains)

The app shows the name **Quark** to people. Internal names keep the old one on purpose: the GCP project `birdbrain-514606`, the `birdbrains-api` service, `birdbrains-*` secrets, the Python package `birdbrains`, Firestore collections and localStorage keys. The brand (name, logo, colours) comes from the Boson kit (`aero-kit/brands.json` on Maalik's PC, `node sync.mjs` writes `lib/boson/brands.ts`); app icons come from `node tools/make_pwa_icons.js`.

Next.js 15 (App Router) + React 19 + Tailwind CSS 3 frontend built from the BirdBrains UI/UX spec, plus a Python backend in [`backend/`](backend/README.md). Team roles, branch rules and the API contract: [`docs/TEAM.md`](docs/TEAM.md).

With no environment variables set the site runs on demo data from `mocks/birdBrainsMockData.json`. Set `NEXT_PUBLIC_API_URL` (see `.env.example`) and it switches to real sign-in, real uploads and live dashboards.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Publish it

The live site is https://quark.study, a custom domain on Firebase Hosting project `boson-quark` (also served at https://boson-quark.web.app; https://www.quark.study and https://quark.boson.systems redirect to https://quark.study). The same build is also published to https://birdbrain-514606.web.app so the first address keeps working. The API, Firestore and sign-in stay in GCP project `birdbrain-514606`. From Google Cloud Shell, in the repo root:

```bash
./deploy-web.sh            # builds with the live API + Firebase config, then deploys
```

Roll back from Firebase console > Hosting > Release history.

## Routes

| Route | What it is |
|---|---|
| `/` | Split hero (six-pillar framework) + quick sign-in with Student / Parent demo personas |
| `/student` | Grader score (answers that check out + key steps shown) and skills score (six-pillar points, 2/2/2/2/1/1 per question), affect & mindset card, strengths and things to work on per pillar, step-by-step error localization with carry-forward badges, 3-stage worksheet (A: Diagnostic Mirror, B: Faded Scaffolding, C: Independent Transfer + checklist) |
| `/parent` | Friction alerts with at-home prompts, EWMA mastery chart with 2-week projection, EQAO Level 1–4 forecast, pillar error distribution |
| Capture modal | "Upload Work" button on every page. Student ID, course (MTH1W / MPM2D), unit + topic tags, multi-file drag-and-drop. Each photo is checked in the browser for resolution (shorter side ≥ 1080px) and sharpness (variance of the Laplacian) and rated Excellent / Acceptable / Too Blurry. Submitting builds a `SubmissionIngestionPayload` and walks through Uploading → Pre-Checking Sharpness → Ingesting via Pipeline → Processing Diagnostic. |

The Student / Parent toggle in the navbar switches views with client-side navigation (no reload).

## Layout

```
app/                 layout (navbar, FAB, modal), pages
components/student/  AffectCard, PillarCards, StepDiagnostics, WorksheetViewer
components/parent/   MasteryChart, EqaoForecast, PillarErrorChart, FrictionAlerts
components/          Navbar, CaptureFab, CaptureModal
lib/imageQuality.ts  resolution + Laplacian-variance blur check
lib/projections.ts   EWMA trend projection, EQAO probability spread
lib/mockData.ts      typed access to the mock payloads (demo mode)
lib/api.ts           API client
lib/session.tsx      sign-in state (Firebase), active student
backend/             Python API + AI pipeline (see backend/README.md)
types/birdBrains.ts  interfaces from the UI spec, with the pipeline spec's pillar and affect names
mocks/               mock payload pack from the spec, renamed to match
```

## Demo mode vs live mode

| | Demo (no `NEXT_PUBLIC_API_URL`) | Live |
|---|---|---|
| Sign-in | Demo personas | Email + password (Firebase Auth), student or parent. Students get a link code; parents enter it to follow their child |
| Upload | Simulated with timers | Photos go to the API, which re-checks quality, then runs the two-stage diagnostic |
| Dashboards | Mock payloads | Latest grading, worksheet (built overnight) and parent summary from the API |

Pillars and affect states use the AI pipeline spec's names: the six pillars `CON`, `STR`, `PRC`, `FAC`, `COM`, `TST` and the five affect states.

## Known gaps

- Blur thresholds (`BLURRY_BELOW`, `EXCELLENT_ABOVE` in `lib/imageQuality.ts`) are first guesses and should be tuned on real phone photos.
- The parent payload only has a single EQAO level + confidence, so the Level 1–4 bars spread the remaining probability by distance from the forecast. The EWMA projection is also computed client-side from history.
- The student dashboard shows the latest diagnostic only; there is no history view yet.
