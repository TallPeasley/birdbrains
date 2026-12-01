# Quark feedback fixes (plan only, no code yet)

Tester feedback from Kelsey, 2026-12-01. Every root cause below was confirmed by
reading the code on `main` at `8edea9e`; file references point at that commit.
Nothing here changes how the grader judges work, only how results are added up
and shown. Internal ids (`QK_*`, `QUIRK`/`ANTIQUIRK` enums, Firestore fields) stay
the same, so stored gradings keep working.

## How scoring works today (two separate systems)

1. **Pillar points.** For every question the grader gives each pillar points:
   Concepts 2, Strategy 2, Procedure 2, Calculation 2, Communication 1, Test habits 1,
   so **10 points per question** (`backend/birdbrains/pipeline.py:271-274`). It deducts
   only from the pillar of each mistake's root cause. A page's points are summed per
   pillar over its questions (`pipeline.py:574-590`) and the page total is the sum of
   the pillars (`projections.py:247-248`).
2. **Checks (quirks).** Separately, 24 checks, 4 per pillar, are marked MET, MISSED or
   NOT_TESTED on every question. A pillar earns its quirk when 2/3 or more of the
   checks that applied were met, and its antiquirk at 1/4 or fewer
   (`backend/birdbrains/quirks.py:63-71`). On a multi-question page the checks are
   **added up over every question** (`quirks.py:150-157`). Checks never change points.

Kelsey met both systems on one screen, plus a right/wrong idea of scoring from school.

---

## 1. Two scores (95% and 47.5/50) and "0 antiquirks"

**Confirmed root cause.**
- 95% and 47.5/50 are the same number shown two ways: the score ring shows
  `47.5 out of 50` (`components/student/AffectCard.tsx:67,91-97`), while the history
  list and upload header show it as a percent (`StudentDashboard.tsx:633-655`,
  `components/account/UploadHistory.tsx:93-95,403,556`).
- It is not 60% because points come from the six pillars, not right/wrong: 5 questions
  × 10 points = 50, and the two wrong answers lost only the points of the pillars their
  root mistakes sat in (2.5 points in total here). Nothing on the page says so.
- "0 antiquirks" counts **pillars**, not missed questions
  (`components/student/Quirks.tsx:33-34`). With 5 questions, a pillar's checks are
  summed (up to 20), so two missed checks among many met ones never reach the 1/4
  threshold. Missed questions are never counted anywhere.

**Proposed fix.**
- One headline everywhere: the percent (`95%`). The ring shows `95%` in the middle;
  the raw `47.5 / 50` moves into the explainer below. History list and upload header
  show only the percent.
- Add a "How this score works" line under the ring: *"Your score comes from checking
  every step against six skills (pillars), not just whether the final answer is right.
  Each question is worth 10 points spread over the pillars, and a mistake only costs
  points in the pillar it came from."* with a link to the key (item 5).
- Add a plain fact line beside it: **"Answers that check out: 3 of 5"**, from the
  existing `finalAnswerVerification.satisfiesInitialQuestion` per question (already used
  for the green/red dots at `StepDiagnostics.tsx:110-129`). This is a count, not a second
  score. *Decision for Maalik: keep or drop this line.*
- Replace the "N quirks · N antiquirks" header with "N strengths · N to work on" (see
  item 5), where "to work on" counts pillars marked "Needs work" under the new rule in
  item 2, so a page with mistakes can no longer read "0".

## 2. Green starred chips on the pillar that was flagged

**Confirmed root cause.**
- The per-question chips (`StepDiagnostics.tsx:269` → `PillarQuirkChips`,
  `Quirks.tsx:131-150`) colour a pillar green with a star whenever its status is QUIRK.
- The status comes only from the checks. A root error forces MISSED only on the checks
  that list it under "cancelled by" (`quirks.py:74-101`), which is usually one of the
  pillar's four. So a question with a Procedure mistake can still have 3 of 4 Procedure
  checks met, which is a quirk (`pillar_status`, `quirks.py:63-71`).
- Some errors miss their own pillar entirely: `PRC_ORDER_OF_OPERATIONS` only cancels a
  Calculation check, and `TST_MISREAD_GIVEN` cancels no check at all (checked against
  `quirks.json` and `error_codes.json`). So Procedure can stay fully green with a
  Procedure error.

**Proposed fix.**
- Rule change in `quirks.py` (and the mirror in `lib/quirks.ts`): a pillar with a
  **root error on that question** cannot be a quirk; it is "Needs work" if its checks
  are weak, otherwise "On the way". On a whole page, a pillar with any root error is
  capped at "On the way". Computed at read time, so it applies to old gradings too
  (statuses and tallies are recomputed in `projections.py:131-161`, `api.py:1360`,
  `reports.py:56`).
- Chip colours: flagged pillar = amber "Needs work" chip with a warning icon, never a
  star; strength = green with star; on the way = neutral grey. Same mapping in
  `STATUS_STYLE` (`lib/quirks.ts:51-56`), the pillar cards and the upload chips
  (`CaptureModal.tsx:1299`, `UploadHistory.tsx:475`).
- Tests in `backend/tests/test_quirks.py`: a question with a PRC root error and 3/4
  PRC checks met is not a quirk; `PRC_ORDER_OF_OPERATIONS` caps Procedure.

## 3. "Each pillar has 4 checks" but cards show 4 to 13

**Confirmed root cause.** Every pillar does have exactly 4 checks (asserted in
`test_quirks.py:17-20`), but on a page with several questions the card shows the
**sum over questions** (`"{met} of {tested} checks met"`, `Quirks.tsx:84-86`, fed by
`upload_pillar_counts`, `projections.py:145-160`). With 5 questions a pillar can show up
to 20; Test habits happened to show 4. The copy at `Quirks.tsx:43-44` never says counts
add up.

Stale "4 pillars" copy: this repo's `README.md:31-32,63` and `docs/TEAM.md:143` still
say four pillars. The Boson README Kelsey's note refers to lives in Maalik's local
`boson-unified-rebrand` staging folder (`quark/README.md`, `higgs/README.md`), which is
not on GitHub, so it is listed here but fixed separately on the PC.

**Proposed fix.**
- Card line becomes "9 of 13 checks met across 5 questions" (single question: "3 of 4
  checks met").
- Intro copy generated from real counts: `CHECKS.filter(pillar).length` for "4 checks
  per question" and the question count for the total, instead of the hard-coded "4".
- Fix the stale "4 pillars / four-pillar" lines in `README.md` and `docs/TEAM.md`.

## 4. Concepts lists 5 checks but its breakdown is out of 10

**Confirmed root cause.** These are the two systems above, not "2 points per check".
`/ 10` is Concepts' **points**: 2 per question × 5 questions (`pipeline.py:272`,
`pipeline.py:580`). "5 checks" is how many Concepts **checks** applied across the 5
questions. They are unrelated numbers, and `PillarCards.tsx:28-34` shows `8 / 10` with
no unit.

**Proposed fix.**
- Pillar breakdown cards say "8 of 10 points" with a sub-line "2 points per question ×
  5 questions" (built from each pillar's max per question and the question count).
- The checks section always says "checks", the breakdown always says "points", and
  the key (item 5) says checks never change points.

## 5. Too many schemes; quirk vs antiquirk is confusing

**Confirmed root cause.** One results page shows points per pillar (`PillarCards`),
check counts per pillar, quirk/neutral/antiquirk badges (`Quirks.tsx`), and a tracker
counting quirks/antiquirks over time, with no key. "Antiquirk" appears in student copy
in `Quirks.tsx` (headings, badges, tracker), `CaptureModal.tsx:1298`,
`StudentDashboard.tsx:791` and `lib/quirks.ts:43-56`.

**Proposed fix.**
- A short collapsible key on the results page, above the pillars:
  - **Pillar**: one of six skills every step is checked against.
  - **Points**: each question is worth 10, split across the pillars. This is your score.
  - **Check**: a good habit we look for (4 per pillar per question). Checks never change
    your score.
  - **Strength** ★: you met most checks in a pillar and made no mistake in it.
  - **Needs work**: you missed most checks, or made a mistake in that pillar.
- One scale on screen: percent for the headline, "X of Y points" for pillars, and
  "X of Y checks" for habits, each labelled with its unit.
- Display names (ids unchanged): quirk → "Strength", neutral → "On the way",
  antiquirk → "Needs work", in student, parent and teacher views. Headings become
  "Strengths and things to work on". The tracker reads "★ 3 strengths · 1 to work on".
- Regenerate `docs/QUIRKS.md` via `backend/tools/error_codes_doc.py` with the new rule
  and wording.

---

## Out of scope

- No change to the grader prompt, point values, error codes or check list.
- No deploy, no push to `main`. After approval: one implementation PR on top of this one.

## Files that will change

`backend/birdbrains/quirks.py`, `backend/birdbrains/quirks.json` (about text),
`backend/tools/error_codes_doc.py`, `docs/QUIRKS.md`, `backend/tests/test_quirks.py`,
`lib/quirks.ts`, `components/student/Quirks.tsx`, `components/student/AffectCard.tsx`,
`components/student/PillarCards.tsx`, `components/student/StepDiagnostics.tsx`,
`components/student/StudentDashboard.tsx`, `components/account/UploadHistory.tsx`,
`components/CaptureModal.tsx`, `README.md`, `docs/TEAM.md`.
