# Error codes for other subjects

Maths has its own list (`backend/birdbrains/error_codes.json`). These are the lists for
the other subjects, and how grading uses them.

| Subject | File | Courses | Codes |
|---|---|---|---|
| Chemistry | `backend/birdbrains/subjects/chemistry.json` | SNC1W, SNC2D, SCH3U, SCH4U, SCH4C | 49 |
| Physics | `backend/birdbrains/subjects/physics.json` | SNC1W, SNC2D, SPH3U, SPH4U, SPH4C | 48 |
| Biology | `backend/birdbrains/subjects/biology.json` | SNC1W, SNC2D, SBI3U, SBI3C, SBI4U | 48 |
| Earth & space science | `backend/birdbrains/subjects/earth_science.json` | SNC1W, SNC2D, SES4U | 49 |
| English | `backend/birdbrains/subjects/english.json` | ENL1W, ENG2D, ENG3U/C, ENG4U/C, OLC4O, OSSLT | 49 |
| History, Geography & Civics | `backend/birdbrains/subjects/history_geography.json` | CGC1W, CHC2D/P, CHV2O, CHA3U, CGG3O, CHY4U, CGW4U | 48 |

Readable versions of each list are in [docs/subject-codes/](subject-codes/).
They are generated: edit the JSON, then run
`python backend/tools/subject_codes_doc.py`.

## Format

Each file follows the maths list (`backend/birdbrains/error_codes.json`):

- Six pillars with the same ids as maths: `CON STR PRC FAC COM TST`. Each
  subject sets its own pillar **name** and **scope**, its points per pillar
  (`max_score`, summing to 10) and which pillars count as slips (`slip`, for
  the speed-bump view).
- `decision_order`: the questions the grader asks, in order, to pick a pillar.
- Codes have the same fields as maths: `id` (readable, prefix = pillar),
  `pillar`, `name`, `plain_name` and `student_help` (the only things students
  and parents see), `description`, `example`, `tell_apart` (`{code, how}`;
  `code` is null when the alternative is not another code), `remediation`,
  `legacy_ids` (empty for now).

**Shared ids mean the same thing everywhere.** When a subject uses an id that
maths also uses (for example `FAC_UNIT_CONVERSION`, `COM_MISSING_UNITS`,
`TST_DISTRACTOR_TRAP`), its name, plain name, student help and description
are copied from the maths list; only the example and tell-apart notes are
subject-specific. That lets reports compare habits like "missing units" or
"left blank" across subjects. `backend/tests/test_subject_taxonomies.py` fails
if a shared id drifts.

## Pillars by subject

The three sciences keep the maths pillars as they are, with the scopes
rewritten for each science. Biology's Calculation & Recall pillar is mostly
recall (terms, labels, sequences), not arithmetic.

**English needs different pillars,** because an essay has no "calculation"
and "procedure" is really about using evidence. Same ids, new meanings:

| Id | Maths / sciences | English | History, Geography & Civics |
|---|---|---|---|
| CON | Concepts | Reading & Understanding | Historical & Geographic Thinking |
| STR | Strategy & Setup | Thesis & Organisation | Argument & Inquiry |
| PRC | Procedure | Evidence & Analysis | Evidence & Sources |
| FAC | Calculation & Recall | Grammar & Mechanics | Facts & Recall |
| COM | Communication | Style & Expression | Communication |
| TST | Test Habits | Task Habits | Test Habits |

For English and history the points are weighted differently (CON 2, STR 2,
PRC 2, FAC 1, COM 2, TST 1), because grammar slips matter less than
expression in an essay, and only FAC and TST count as slips. These are
proposals to review.

Keeping the same six ids means the dashboards, pillar cards and charts work
for every subject; only the labels change per subject.

## How grading uses them

Every subject is graded (`gradable_subjects` in `curricula/curricula.json`).
`backend/birdbrains/subject_grading.py` holds the parts that differ; everything else
(per-question grading, the repair retry, storage, reports) is shared with maths.

- **Subject of a page.** It starts as the student's own course. The upload window has a
  subject choice, sent as `subject` on `POST /submissions`, `/submissions/batch` and
  `/phone-uploads`; `curricula.course_for_subject` turns it into the same grade's course.
  A general science page uses the list of the topic it matches, or all four science lists.
- **Two families.** *Science* reads explanations by sentence, calculations by line and
  describes diagrams. *Writing* (English; history, geography and civics) reads sentence by
  sentence, accepts any supported view, groups repeated slips, and never writes the essay.
  Each has its own Stage 1 and Stage 2 instructions. The maths prompts, schema and context
  are exactly what they were.
- **What the model may answer.** `response_schema(subject)` offers only that subject's codes
  and its family's 24 checks. Stored records accept every subject's.
- **Quirk checks.** `quirks_science.json` and `quirks_writing.json`, 4 per pillar, same rules
  as maths.
- **Ledger.** Strand names belong to one subject ("Other English" for unmatched work). The
  level forecast uses maths strands only and is null without maths work.
- **Wrong subject.** Stage 1 stops a page from another subject with upload code 203, and the
  same photo can be sent again under the right one.
- **Site.** `lib/generated/subjects.json` (made by `python backend/tools/site_subject_data.py`,
  a test checks it is fresh) holds only the names and help lines people see.
  `lib/subjectWords.ts` has the wording for steps, lines and sentences.

## Not done yet

- **Teacher review.** The lists and points were drafted without a subject teacher.
- **Practice worksheets.** The generator and its checks are maths-only. Other gradings get
  worksheet status `NOT_OFFERED`.
- **Gold set.** `ai_eval` has maths pages only, so accuracy in other subjects is not measured.
- **Other subjects.** French, computer science and others are not started.
