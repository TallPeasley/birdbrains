# Quark team handoff (formerly BirdBrains)

Who owns what, how we branch and review, the API the UI is built against, and
how to run everything on your own machine with no cloud account. Launch is
the **week of 2026-11-30** (the original plan said Mon Dec 14, 2026). The day-by-day plan is in TickTick (list 🐦BirdBrains),
with a copy in this repo at [`docs/PLAN.md`](PLAN.md); task titles start with the owner.
Gemini (Antigravity) picks up its `Gemini:` tasks from `docs/PLAN.md`.

## 1. People and folders

| Owner | Owns | Does not touch |
|---|---|---|
| **Gemini** (UI, via Google Antigravity) | `app/`, `components/`, `extension/` (Chrome extension), page styles, `public/` | `backend/`, `lib/api.ts`, `types/birdBrains.ts` |
| **Claude** (API, AI pipeline, infrastructure, privacy) | all of `backend/` including the AI pipeline (`pipeline.py`, `taxonomy.py`, `batch_engine.py`, `ai_eval/`), `backend/deploy.sh`, `lib/api.ts`, `lib/session.tsx`, `types/birdBrains.ts`, `docs/TEAM.md`, `docs/PLAN.md` (except ticking your own task) | UI layout and visual design |
| **Maalik** | Product decisions, GCP/Firebase consoles, test photos and grading reviews | |

There is no freelancer (Maalik, Nov 16). Claude owns the AI pipeline, prompts and accuracy work.

Shared files, changed only with the owner's review:
- `types/birdBrains.ts` is the contract between UI and API. Gemini may ask for
  a field; Claude adds it to the API and the type in the same PR.
- `mocks/birdBrainsMockData.json` (demo data) must always match `types/birdBrains.ts`.
  Anyone may add mock entries; keep them valid against the types.
- `lib/errorCodes.ts` mirrors `ERROR_CODES` in `backend/birdbrains/taxonomy.py`.
- `lib/pillars.ts`, `lib/projections.ts`, `lib/imageQuality.ts`: UI helpers, Gemini
  may edit; tell Claude if `imageQuality.ts` thresholds change (the server checks the same limits).

## 2. Branches, PRs and reviews

- `main` is what ships. Nobody pushes to it directly. Claude merges its own PRs once the build and tests pass (Maalik, Nov 13), and **merges Gemini's PRs once they pass the review below** (Maalik, Nov 15). Anything that fails the review stays open with a comment saying what to fix.
- **Gemini pushes only to `gemini/*` branches** (e.g. `gemini/upload-states`).
  Claude uses `claude/*`.
- One task per PR, titled like the TickTick task. Say in the description which
  task it closes and paste a screenshot for UI changes.
- Before asking for a merge: `npm run build` passes (static export), and for
  backend changes `cd backend && pytest` passes.
- **Claude reviews every Gemini PR** against this contract: calls go through
  `lib/api.ts`, response fields match `types/birdBrains.ts`, demo mode still works
  with no `NEXT_PUBLIC_API_URL`, nothing outside the owner's folders changed.
- If a PR needs a new endpoint or field, open it anyway with the UI against mock
  data and say what is missing; Claude adds the API side.
- Never commit secrets, `.env.local`, student photos or real student names.

## 3. How the frontend talks to the API

- Every call goes through `api` in `lib/api.ts`. Do not call `fetch` to the API
  from components. If you need a new call, ask Claude (or add it to `lib/api.ts`
  in your PR and Claude will check it).
- The session (`useSession()` in `lib/session.tsx`) gives you the signed-in
  profile, the Firebase ID token and `demo`. In **demo mode** (no API URL, or the
  "Try the demo" card) pages read `mocks/birdBrainsMockData.json`; every new
  screen needs a demo state.
- Errors arrive as `ApiError { status, detail }`. `detail` is a sentence you can
  show to the user, except the codes listed under each route below.
- Live API: `https://quark-api-egtdaut36a-nn.a.run.app`
  (Cloud Run, Montréal). Live site: https://quark.study (custom domain on Firebase Hosting project `boson-quark`; also served at https://boson-quark.web.app; quark.boson.systems redirects to quark.study), published by a merge to `main` (`docs/DEPLOY.md`).

## 4. API contract

Auth: every route except `/health` needs `Authorization: Bearer <Firebase ID token>`.
JSON is camelCase. Ids: `stu_` + 12 characters (student), `sub_` (submission),
`grd_` (grading), `wks_` (worksheet). Students and parents only ever see their
own or their linked children's data; anything else is a 404.

| Method and path | Who | Returns | Notable errors |
|---|---|---|---|
| `GET /health` | anyone | `{"ok": true}` | |
| `GET /me` | signed in | `UserProfile` | 401 not signed in, 403 `PROFILE_REQUIRED` (show the "who are you" step) |
| `POST /me` `{role, name, course?}` | signed in | `UserProfile` (students get a `studentId` and a `linkCode`) | 422 student without course. Role cannot change later |
| `PATCH /me` `{name}` | signed in | `UserProfile` | |
| `DELETE /me` | signed in | 204. A student's account goes with all their data; a parent's account only | Ask for confirmation first; sign the user out after |
| `POST /me/children` `{linkCode}` | parent | `UserProfile` with `childStudentIds` | 404 unknown code, 403 not a parent |
| `GET /me/classes` | student | `ApiClass[]` | |
| `POST /me/classes` `{joinCode}` | student | `ApiClass[]` after joining (codes are 6 characters, any case) | 404 unknown code, 403 not a student |
| `DELETE /me/classes/{classId}` | student | `ApiClass[]` after leaving | |
| `DELETE /students/{id}` | the student, or a linked parent | 204. Deletes every photo, diagnostic, worksheet and the student's account | 404 |
| `POST /submissions` multipart | student, linked parent | `SubmissionIngestionPayload`, 201 | 422 bad file, below 1080p or too blurry; 413 over 12 MB; **409 same photo already uploaded** (`Location` header = the earlier submission); 503 privacy check failed, try again |
| `GET /submissions/{id}` | owner | `SubmissionIngestionPayload` | 404 |
| `GET /submissions/{id}/files/{i}` | owner | the image, with names blacked out | 404; 410 `PHOTO_EXPIRED` (class imports and photos from before binders are deleted after 90 days) |
| `DELETE /submissions/{id}/files` | owner | 204. Deletes a checked page's photos; the result stays | 404; 409 `NOT_CHECKED_YET` |
| `POST /students/{id}/saved` multipart | student, linked parent | `ApiSavedWork`, 201. Keeps files in a binder without a check (`files` 1 to 25, `subject`, `title`, `keepDays` 0, 30, 90 or 365 with 0 for no end date, `blurNames` default true). Never counted | 422 code 105, 107, 109; 413 code 106 (25 MB a file, 30 MB in all); 503 code 302 |
| `GET /students/{id}/saved` | owner | `ApiSavedWork[]`, newest first | |
| `GET /saved/{id}/files/{i}` | owner | the file | 404 |
| `PATCH /submissions/{id}/files` `{keepDays}` | owner | `SubmissionIngestionPayload`. How long a checked page's photos are kept, from today | 404; 409 `NOT_CHECKED_YET`; 410 `PHOTO_EXPIRED` |
| `PATCH /saved/{id}` `{title?, subject?, keepDays?}` | owner | `ApiSavedWork`, renamed, moved to another binder or kept for longer or shorter. Past `deleteOn` it is hidden at once and deleted by the nightly job | 404, 422 |
| `DELETE /saved/{id}` | owner | 204 | 404 |
| `POST /submissions/{id}/process` | owner | `{submission, grading}`; `grading` is null when `status` is `NEEDS_RETAKE` | 502 pipeline failed (show "try again") |
| `POST /submissions/batch` multipart | student, linked parent | `ApiBatch`, 201, status `UPLOADED`. Slides (`uploadMode` `SLIDES_DECK`: `.pptx`, PDF, images, 1 to 25 files) or textbook pages (`TEXTBOOK_ASSIST`: PDF, images, 1 to 10). See "Slides and textbook pages" below | 422 code 105 bad type, 107 count or no topic, 109 subject not available; 413 code 106 (25 MB a file, 30 MB in all); 402 `FREE_LIMIT_REACHED`; 503 code 302 |
| `POST /submissions/batch/{id}/process` | owner | `ApiBatch` `READY` with `practice` (slides) or `textbookHints` (textbook), or `FAILED` with `failureCode` (207 nothing readable, 5xx ours). Synchronous (about 20 to 60 s), idempotent | 404 |
| `GET /submissions/batch/{id}` | owner | `ApiBatch` (poll `status`: `UPLOADED → READING → GENERATING → READY`/`FAILED` while processing) | 404 |
| `GET /students/{id}/batches` | owner | `ApiBatch[]`, newest first, max 200 | |
| `GET /students/{id}/gradings` | owner | `Stage2GradingAndAffectOutput[]`, newest first, 50 at a time (`?skip=50` for the next) | |
| `GET /students/{id}/gradings/latest` | owner | `Stage2GradingAndAffectOutput` | 404 `NO_GRADED_WORK` (empty state) |
| `GET /gradings/{id}` | owner | `Stage2GradingAndAffectOutput` | 404 |
| `GET /gradings/{id}/worksheet` | owner | `WS_3STAGE_V1` | 404 `WORKSHEET_QUEUED` / `WORKSHEET_PENDING` (made overnight), `WORKSHEET_NOT_NEEDED` (no errors), `WORKSHEET_FAILED` |
| `GET /gradings/{id}/worksheet.pdf` | owner | the worksheet as a PDF download | same 404 codes as the worksheet route |
| `POST /gradings/{id}/worksheet/generate` | owner, Pro | makes sections A to C now instead of overnight (about 10 s) and returns `WS_3STAGE_V1` with an empty practice set; a ready one is returned as is | 402 `PRO_ONLY`, 409 `WORKSHEET_NOT_NEEDED`, 502 `WORKSHEET_NOT_MADE` (failed the checks; stays queued for the night) |
| `POST /gradings/{id}/worksheet/practice` | owner, Pro | adds the 8-problem practice set (section D) to a ready worksheet that has none (about 10 to 20 s) and returns the whole `WS_3STAGE_V1`; one that has a set is returned as is | 402 `PRO_ONLY`, 404 `WORKSHEET_NOT_READY`, 502 `PRACTICE_NOT_MADE` (failed the checks; the site offers Try again) |
| `POST /uploads` `{studentId, course, unitTopic, sharpnessScore}` | student, linked parent | `ApiUploadTicket {uploadId, uploadUrl, method, expiresAt, maxBytes}` | 402 `FREE_LIMIT_REACHED` |
| `PUT {uploadUrl}` raw image bytes, no sign-in header | whoever holds the link | `SubmissionIngestionPayload`, 201 | same errors as `POST /submissions`; 404 used or wrong link; 410 `UPLOAD_LINK_EXPIRED` |
| `GET /students/{id}/parent-summary` | linked parent (or the student) | `ParentProjectionSummary` | 404 `NO_GRADED_WORK` |
| `POST /internal/batch/worksheets/{submit,collect}` | Cloud Scheduler only | | not for the UI |
| `POST /internal/schools`, `POST /internal/schools/{id}/classes` | admin token only | school, class with `joinCode` | not for the UI |
| `GET /students/{id}/usage` | owner | `ApiUsage` | |
| `POST /internal/users/{uid}/plan` `{plan}` | admin token only | `UserProfile` | not for the UI; replaced by billing later |

### Slides and textbook pages

`POST /submissions/batch` form fields: `studentId`, `uploadMode` (`SLIDES_DECK` or
`TEXTBOOK_ASSIST`), `unitTopic` (1 to 200 characters), `files`, and optional `course`
(defaults to the student's). Files are checked by their bytes, not their names. No
sharpness score: the blur check is for photos of handwriting only. One batch counts as
one upload toward the Free monthly limit. Then call `.../process` (`api.processBatch`)
and poll `GET /submissions/batch/{id}` for progress, the same pattern as photos.

- `SLIDES_DECK` → `practice {title, summary, problems: [{number, prompt, answer, hint,
  difficulty: WARM_UP | CORE | STRETCH}]}`: new problems on what the slides teach.
- `TEXTBOOK_ASSIST` → `textbookHints: [{label, statement, hints (1 to 4, each more
  specific), check}]`: hints per problem on the pages, never the final answer.
- Privacy: screenshots and page images get the same name blur as photos before they are
  stored; PDFs and `.pptx` are stored as sent. Everything is under
  `binders/{studentId}/`, so it is kept until the family deletes it or uses "delete my data".
- `SubmissionIngestionPayload.uploadMode` is always `WORKSHEET_PHOTO`; batches are
  their own type (`ApiBatch` in `types/birdBrains.ts`).

Upload form fields for `POST /submissions`: `studentId`, `course` (`MTH1W` or
`MPM2D`), `unitTopic` (1 to 200 characters), `sharpnessScore` (0 to 100, from
`lib/imageQuality.ts`), and 1 to 6 `files` (JPEG, PNG or WebP). Submission
`status` goes `UPLOADED → TRANSCRIBING → GRADING → GRADED`, or ends in
`NEEDS_RETAKE` or `FAILED`.

`UserProfile` now also has `tenantId` and `classIds`. `ApiClass` is
`{classId, className, gradeLevel (3 to 12), schoolId, schoolName}`.

**Privacy, for UI copy:** before a photo is stored or analysed, BirdBrains
finds the name, date, class, period, teacher and student-number fields on the
page and blurs what is written in them, blurs any other names, dates, emails or
phone numbers it finds, and removes location data from the photo. Work a family
sends stays until they delete it; class imports are deleted after 90 days.

### Plans (Free and Pro)

Every account has `plan`: `free` (default) or `pro`. A student is on Pro if
their own account or any linked parent's account is Pro. No billing yet: plans
are set with the admin route below.

| | Free | Pro |
|---|---|---|
| Uploads | 10 per student per calendar month (server setting) | unlimited |
| Diagnosis: steps, 4 pillars, error codes, feedback message | yes | yes |
| Mood / friction (`affectState`, parent friction alerts) | no: `affectState` is `null`, alerts are `[]` | yes |
| Scaffolding mode (speed bump, de-escalation) | no: `scaffoldingMode` is `null` | yes |
| Nightly 3-stage worksheet | no: worksheet route returns 404 `WORKSHEET_PRO_ONLY` | yes |
| Mastery chart, EQAO forecast, error distribution | yes | yes |

- `GET /students/{id}/usage` → `ApiUsage {studentId, plan, monthlyLimit, usedThisMonth, remaining, resetsAt}`
  (`monthlyLimit`/`remaining` are `null` on Pro). Show "3 of 10 AI checks left this month".
- Upload when nothing is left: **402 `FREE_LIMIT_REACHED`**. Show the upgrade screen.
- Each grading has `plan` (the plan it was graded under), so old Free results stay
  without mood even after upgrading.
- Paywall screens: show what Pro adds (mood and friction insights, worksheets,
  unlimited AI checks). There is no checkout yet; "Upgrade" can say "coming soon"
  or collect interest.
- Human review of grades is **not** part of launch: there is no review queue.
  Unreadable pages come back as `NEEDS_RETAKE`; ask for a clearer photo.

### Upgrading to Pro (Stripe)

- `POST /billing/checkout` → `{url}`. Send the browser to `url` (Stripe Checkout, monthly Pro
  subscription). Stripe returns to `/account?upgrade=success` or `/account?upgrade=cancelled`.
  409 `ALREADY_PRO`; 503 `BILLING_NOT_CONFIGURED` (hide the button).
- The plan changes when Stripe confirms the payment, usually within seconds. On the success page,
  re-read `GET /me` until `plan` is `pro` (poll a few times); do not assume it.
- `POST /billing/portal` → `{url}` to Stripe's page for updating the card or cancelling.
  404 `NO_SUBSCRIPTION` if the account never subscribed.
- Cancelling keeps Pro until the paid period ends; then the account goes back to Free on its own.
- `POST /billing/webhook` is for Stripe only.

### Google Classroom (Pro, teacher accounts)

A third role, `teacher`, can be chosen at sign-up (`POST /me {role: "teacher", name}`).
Teachers need Pro; everyone they import is treated as Pro.

1. `GET /classroom/status` → `{configured, plan, connected}`. Free → upgrade prompt.
2. `POST /classroom/connect` → `{url}`. Send the browser there (Google consent). Google returns to
   `/teacher?classroom=connected` or `/teacher?classroom=failed`. 402 `PRO_ONLY`, 403 not a teacher,
   503 `CLASSROOM_NOT_CONFIGURED`.
3. `GET /classroom/courses` → `[{id, name, section}]`; `GET /classroom/courses/{id}/coursework` →
   `[{id, title}]`. 409 `CLASSROOM_NOT_CONNECTED` → show "Connect" again.
4. `POST /classroom/courses/{id}/coursework/{workId}/import` `{course, unitTopic}` →
   `{imported: [{studentId, studentName, submissionId}], skipped: [{studentName, reason}]}`.
   Photos (JPEG, PNG, WebP) and PDFs that were handed in are imported (first 6 pages); Docs are skipped.
   `partial` lists students whose hand-in was only partly read.
   Then call `POST /submissions/{id}/process` for each imported one (one at a time, show progress).
5. `GET /teacher/students` → `[{studentId, name, course, googleCourseId}]`. A teacher can use every
   `/students/{id}/...`, `/submissions/{id}` and `/gradings/{id}` route for these students.
   `POST /classroom/courses/{id}/import` `{course}` → `ClassroomClass`: copies every student, assignment,
   hand-in status and returned grade. Run again to update. `GET /classroom/classes` lists the copies.
6. `DELETE /classroom` disconnects and deletes the copied grades (students and uploads stay). Deleting the teacher account deletes the imported class data.

There is no teacher dashboard yet: `/teacher` is a new page to build.

### Reports (progress over time, class overview)

- `GET /students/{id}/progress` (`api.progress`) → `ProgressReport`, for the student, a linked
  parent or the teacher who imported them. Works on Free and Pro.
  `{studentId, studentName, course, plan, uploads, firstUploadAt, lastUploadAt, averageMastery,
  masteryByStrand: [{strandName, mastery}], timeline: [{date, strand, scoreFraction, masteryAfter,
  rootErrors, valence}], errorCodes: [{code, name, pillar, count, students, lastSeen}],
  recurringCodes: ["PRC-03"], pillarErrorDistribution}`.
  `timeline` has one point per graded upload, oldest first: plot `masteryAfter` (0 to 1) per strand.
  `valence` (-1 to 1, mood trend) is `null` on Free: show the locked Pro card instead.
  `recurringCodes` are codes given on two or more uploads. With no uploads yet, `uploads` is 0,
  the lists are empty and `averageMastery` is `null`.
- `GET /teacher/report?googleCourseId=` (`api.teacherReport`) → `CohortReport`, Pro teachers only
  (403 for other roles, 402 `PRO_ONLY` on Free). Leave out `googleCourseId` for all classes.
  `{students: [{studentId, studentName, uploads, lastUploadAt, averageMastery, topCode,
  recurringCodes, needsAttention}], uploads, masteryByStrand, errorCodes, pillarErrorDistribution}`.
  `students` lists those needing attention first (average mastery under 0.5, or a recurring code).
  In `errorCodes`, `students` is how many students made that error and `count` how many times.

### Chrome extension upload

1. The popup (signed in with Firebase) calls `POST /uploads` and gets `uploadUrl`.
2. It `PUT`s the captured image bytes (JPEG, PNG or WebP, one page) to `API_URL + uploadUrl`.
   The link works once, for 15 minutes, and needs no sign-in header.
3. The response is the submission. Call `POST /submissions/{id}/process`, then show the result
   link; poll `GET /submissions/{id}` for `status` if you process in the background.

The same checks apply as on the website (size, sharpness score from `lib/imageQuality.ts`,
duplicate photo, plan limit, name blurring).

### Shared vocabulary

- Pillars: `CON` Conceptual, `PRC` Procedural, `FAC` Factual & Calculation, `TST` Test-Taking & Communication.
- Error codes: 48 six-pillar codes (8 each in CON, STR, PRC, FAC, COM, TST) with readable ids like `PRC_STEP_OMITTED`, all in `backend/birdbrains/error_codes.json` (the backend loads it in `codes.py`, the site imports it in `lib/errorCodes.ts`). Edit only that file, then run `python backend/tools/error_codes_doc.py` to refresh `docs/ERROR_CODES.md`. Old ids (CON-01 ... TST-04) are remapped on load through `legacy_ids`, never reused.
  They appear as `entityExtractions[].misconceptionId`.
- Affect states: `CONFIDENT_MASTERY`, `PRODUCTIVE_STRUGGLE`, `HIGH_FRICTION_FRUSTRATION`,
  `COGNITIVE_OVERLOAD_AVOIDANCE`, `RUSHED_CARELESSNESS`.
- Scaffolding modes: `HIGH_SUPPORT_DEESCALATION`, `METACOGNITIVE_SPEED_BUMP`, `STANDARD_PROGRESSIVE_FADE`.
- Severity: `LOW`, `MEDIUM`, `HIGH`. EQAO forecast: `LEVEL_1` to `LEVEL_4`.

### Example responses

These are real responses from the local backend with the fake model (section 5).

`POST /me` (student):

```json
{
  "uid": "alex", "role": "student", "name": "Alex Mercer",
  "studentId": "stu_zvd02PynvXEK", "course": "MPM2D",
  "linkCode": "DBLE7QA2", "childStudentIds": []
}
```

`POST /submissions` (201):

```json
{
  "submissionId": "sub_1RsTqeFoHYAV", "studentId": "stu_zvd02PynvXEK",
  "course": "MPM2D", "unitTopic": "Completing the Square · vertex form",
  "imageResolution": {"width": 1600, "height": 1200},
  "sharpnessScore": 82.0, "isQualityPassed": true,
  "uploadedAt": "2026-11-13T23:18:34.692011+00:00",
  "fileUrls": ["/submissions/sub_1RsTqeFoHYAV/files/0"],
  "status": "UPLOADED", "gradingId": null
}
```

`POST /submissions/{id}/process` → `grading` (the `submission` part is as above with `status: "GRADED"`):

```json
{
  "gradingId": "grd_XvY7RkzPMfpl",
  "submissionId": "sub_1RsTqeFoHYAV",
  "studentId": "stu_zvd02PynvXEK",
  "topic": "Completing the Square · vertex form",
  "totalScore": 8.0,
  "maxPossibleScore": 10.0,
  "affectState": "HIGH_FRICTION_FRUSTRATION",
  "supportiveFramingMessage": "Great persistence! You set up the square correctly ...",
  "pillarBreakdowns": [
    {"pillar": "CON", "maxScore": 3.0, "earnedScore": 3.0, "errorCount": 0, "feedback": "You clearly understand how vertex form is built."},
    {"pillar": "PRC", "maxScore": 3.0, "earnedScore": 1.5, "errorCount": 1, "feedback": "One slip when taking -9 out of the bracket in step 4."},
    {"pillar": "FAC", "maxScore": 2.0, "earnedScore": 2.0, "errorCount": 0, "feedback": "Your arithmetic was accurate throughout."},
    {"pillar": "TST", "maxScore": 2.0, "earnedScore": 1.5, "errorCount": 0, "feedback": "State the vertex as a point at the end."}
  ],
  "stepDiagnostics": [
    {"stepNumber": 4, "studentInput": "y = 2(x + 3)^2 - 9 + 5", "isCorrect": false, "pillarImpacted": "PRC",
     "isCarryForwardProtected": false, "explanation": "The -9 leaving the bracket was not multiplied by the outer factor of 2. It should be -18."},
    {"stepNumber": 5, "studentInput": "y = 2(x + 3)^2 - 4", "isCorrect": true, "pillarImpacted": "PRC",
     "isCarryForwardProtected": true, "explanation": "Carry-forward protection: -9 + 5 = -4 is consistent with step 4, so no marks are lost here."}
  ],
  "entityExtractions": [
    {"misconceptionId": "PRC-03", "description": "Did not distribute the leading coefficient to the term removed from the bracket.", "severity": "HIGH"}
  ],
  "scaffoldingMode": "STANDARD_PROGRESSIVE_FADE",
  "gradedAt": "2026-11-13T23:18:34.695545+00:00"
}
```

(Steps 1 to 3 trimmed. `studentInput` may contain LaTeX.)

`GET /gradings/{id}/worksheet`:

```json
{
  "worksheetId": "wks_dYQUKixf9bkT",
  "gradingId": "grd_XvY7RkzPMfpl",
  "title": "Mastering Leading Coefficients in Completing the Square",
  "targetConcept": "Distributing the outer factor when a term leaves the bracket.",
  "sectionA_DiagnosticMirror": [
    {"originalStepText": "y = 2(x + 3)^2 - 9 + 5",
     "annotatedCorrection": "y = 2(x + 3)^2 - (2 * 9) + 5  =>  y = 2(x + 3)^2 - 18 + 5",
     "keyTakeaway": "Any number leaving the bracket must be multiplied by the factor outside."}
  ],
  "sectionB_FadedScaffolding": [
    {"stepNumber": 1, "prompt": "Convert y = 3x^2 + 12x + 1 to vertex form.", "scaffoldingType": "GIVEN",
     "givenContent": "Group and factor out 3: y = 3(x^2 + 4x) + 1", "blankPlaceholder": null,
     "hint": "Check the factoring by redistributing in your head."},
    {"stepNumber": 2, "prompt": "Complete the square inside the bracket.", "scaffoldingType": "PARTIAL_BLANK",
     "givenContent": "y = 3(x^2 + 4x + [ __ ] - [ __ ]) + 1", "blankPlaceholder": "4", "hint": "Half of 4 is 2. Square it."}
  ],
  "sectionC_IndependentTransfer": {
    "problemId": "tp_dYQUKixf9bkT",
    "problemStatement": "Convert y = -4x^2 + 24x - 7 into vertex form and state the maximum point.",
    "targetPillarFocus": "PRC",
    "metacognitiveChecklist": ["I factored out -4 correctly in the first step.", "I multiplied the value removed from the bracket by -4."]
  }
}
```

`scaffoldingType` is `GIVEN`, `PARTIAL_BLANK` or `INDEPENDENT`; `[ __ ]` marks an answer box.

`GET /students/{id}/parent-summary`:

```json
{
  "studentId": "stu_zvd02PynvXEK",
  "studentName": "Alex Mercer",
  "course": "MPM2D",
  "overallEqaoForecast": "LEVEL_4",
  "eqaoForecastConfidence": 53.0,
  "strandMasteries": [
    {"strandName": "Quadratic Relations", "currentEWMAMastery": 0.8,
     "historicalTrajectory": [{"weekLabel": "Wk 1", "score": 80.0}]}
  ],
  "pillarErrorDistribution": [{"pillar": "PRC", "percentageOfTotalErrors": 100.0}],
  "cognitiveFrictionAlerts": [
    {"detectedDate": "2026-11-13", "frictionLevel": "HIGH_FRICTION_FRUSTRATION",
     "topicContext": "Completing the Square · vertex form",
     "actionableParentInsight": "The ideas are understood; the frustration comes from one repeated multiplication slip. ..."}
  ]
}
```

### Coming next (Claude adds them here before the UI task that needs them)

| Due | Endpoints | For Gemini's task |
|---|---|---|
| done | Plans, usage and the 402 limit (section "Plans" above) | Paywall and upgrade screens |
| ~~Wed Nov 18~~ done | Profile, classes and join codes, delete my data (in the table above) | Account and settings screens (Thu Nov 19) |
| done | Extension upload link + status (section "Chrome extension upload") | Chrome extension (Mon Nov 30) |
| done | Worksheet PDF: `api.worksheetPdf` | PDF buttons (Tue Dec 8) |
| done | Privacy policy and terms text: `docs/legal/` | Legal pages + consent (Tue Dec 8) |
| done | Reports: `api.progress`, `api.teacherReport` (section "Reports") | Report screens (Wed Dec 30) |

Build those screens against mock data first if the API is not there yet.

## 5. Run it locally (no cloud account)

Backend with the fake model, in-memory data and dev sign-in:

```bash
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest
BIRDBRAINS_BACKEND=local BIRDBRAINS_MODEL=fake BIRDBRAINS_AUTH=dev BIRDBRAINS_BATCH_TOKEN=dev \
  uvicorn birdbrains.api:create_app --factory --port 8080
```

Every upload gets the completing-the-square diagnostic above. Requests sign in
as whoever `Authorization: Bearer dev:<any-id>` names. Run the nightly worksheet
step by hand with:

```bash
curl -X POST -H 'X-Batch-Token: dev' localhost:8080/internal/batch/worksheets/submit
curl -X POST -H 'X-Batch-Token: dev' localhost:8080/internal/batch/worksheets/collect
```

Frontend against that backend, in `.env.local` at the repo root:

```
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_AUTH_MODE=dev
```

then `npm install && npm run dev` and open http://localhost:3000. With no
`.env.local` at all the site runs on demo data, which is fine for pure UI work.

## 6. Ground rules

- Pillar and affect names are the pipeline spec's (above). Do not rename them in the UI.
- Storage is Firestore (not Postgres). Everything runs in `northamerica-northeast1`.
- No student names in prompts, logs, traces or batch files. Use `stu_` ids.
- Photo checks run twice: in the browser (`lib/imageQuality.ts`) and on the
  server. Keep the limits the same in both.
