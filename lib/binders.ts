// The student's work, filed into one binder per subject. Every record already carries its subject and grade, so a
// binder is a view of the same records: checked pages, slides and textbook help, and work saved without a check.
import { currentCode, errorCodeInfo } from '@/lib/errorCodes';
import { DEFAULT_COURSE, parseCourse, SUBJECTS, uploadSubjects, type SubjectId } from '@/lib/curricula';
import { subjectFamily } from '@/lib/subjectWords';
import type { ApiBatch, ApiSavedWork, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

export interface BinderPage {
  id: string;
  kind: 'work' | 'slides' | 'textbook' | 'saved';
  title: string;
  when?: string;
  /** Score as a percentage, or what the upload is when it is not graded. */
  result: string;
  worksheetReady: boolean;
  /** The grade the student was in when it was filed, e.g. "Grade 9". */
  grade?: string;
}

export interface Binder {
  subject: SubjectId;
  name: string;
  /** Paper colour (`data-paper` in site.css). */
  paper: string;
  /** Newest first. */
  pages: BinderPage[];
  graded: Stage2GradingAndAffectOutput[];
}

/** A mistake that shows up on more than one page of a binder. */
export interface Pattern {
  code: string;
  name: string;
  help: string;
  /** The pages it is on, newest first. */
  pages: { id: string; title: string; when?: string }[];
  outOf: number;
}

const PAPER: Partial<Record<SubjectId, string>> = { science: 'biology', earth_science: 'earth', history_geography: 'history' };
const SHORT: Partial<Record<SubjectId, string>> = { science: 'Science', earth_science: 'Earth science', history_geography: 'History' };

export const percent = (g: Pick<Stage2GradingAndAffectOutput, 'totalScore' | 'maxPossibleScore'>) =>
  g.maxPossibleScore ? Math.round((g.totalScore / g.maxPossibleScore) * 100) : 0;

export const shortSubject = (id: SubjectId) => SHORT[id] ?? SUBJECTS.find((s) => s.id === id)!.name;
export const savedSubject = (w: ApiSavedWork): SubjectId => parseCourse(w.course)?.subject.id ?? 'math';
const gradeOf = (course?: string | null) => parseCourse(course)?.grade.label;

const newestFirst = (a: { when?: string }, b: { when?: string }) => (b.when ?? '').localeCompare(a.when ?? '');
/**
 * Gradings made before other subjects existed have no subject: they are math. The grader names the exact science
 * it saw, but a student whose course is just "Science" keeps it all in one Science binder.
 */
const subjectOf = (g: Stage2GradingAndAffectOutput): SubjectId =>
  subjectFamily(g.subject) === 'science' && parseCourse(g.course)?.subject.id === 'science' ? 'science' : ((g.subject ?? 'math') as SubjectId);

/**
 * One binder for every subject the student can upload, plus any other subject they already have work in. A grade
 * that takes general Science gets a Biology, Chemistry, Physics or Earth binder only once there is work for it.
 */
export function makeBinders(history: Stage2GradingAndAffectOutput[], batches: ApiBatch[], saved: ApiSavedWork[], course?: string | null): Binder[] {
  const batchSubject = (b: ApiBatch) => parseCourse(b.course)?.subject.id ?? 'math';
  const offered = uploadSubjects(course ?? DEFAULT_COURSE).map((s) => s.id);
  const shown = offered.includes('science') ? offered.filter((id) => id === 'science' || subjectFamily(id) !== 'science') : offered;
  const used = new Set<SubjectId>([...shown, ...history.map(subjectOf), ...batches.map(batchSubject), ...saved.map(savedSubject)]);
  return SUBJECTS.filter((s) => used.has(s.id)).map((s) => {
    const graded = history.filter((g) => subjectOf(g) === s.id).sort((a, b) => (b.gradedAt ?? '').localeCompare(a.gradedAt ?? ''));
    const pages: BinderPage[] = [
      ...graded.map((g) => ({
        id: g.gradingId, kind: 'work' as const, title: g.topic || 'Untitled page', when: g.gradedAt,
        result: `${percent(g)}%`, worksheetReady: g.worksheetStatus === 'READY', grade: gradeOf(g.course),
      })),
      ...batches.filter((b) => batchSubject(b) === s.id).map((b) => ({
        id: b.batchId, kind: b.uploadMode === 'SLIDES_DECK' ? 'slides' as const : 'textbook' as const, title: b.unitTopic, when: b.uploadedAt,
        result: b.status === 'FAILED' ? 'Not read' : b.uploadMode === 'SLIDES_DECK' ? 'Slides' : 'Textbook', worksheetReady: false, grade: gradeOf(b.course),
      })),
      ...saved.filter((w) => savedSubject(w) === s.id).map((w) => ({
        id: w.savedId, kind: 'saved' as const, title: w.title, when: w.savedAt, result: 'Saved', worksheetReady: false, grade: gradeOf(w.course),
      })),
    ].sort(newestFirst);
    return { subject: s.id, name: shortSubject(s.id), paper: PAPER[s.id] ?? s.id, pages, graded };
  });
}

/** The binder with the newest page in it, or the first one. */
export function latestBinder(binders: Binder[]): Binder | undefined {
  return [...binders].filter((b) => b.pages.length).sort((a, b) => newestFirst(a.pages[0], b.pages[0]))[0] ?? binders[0];
}

const RECENT = 5;
const QUIET = 3;

/**
 * What keeps happening across a binder's checked pages. Counted from the mistakes the grader already marked, so
 * every line can be traced to its pages.
 * `repeating`: on 2 or more of the last 5 pages. `quiet`: on 2 or more earlier pages and none of the last 3.
 */
export function findPatterns(graded: Stage2GradingAndAffectOutput[]): { repeating: Pattern[]; quiet: Pattern[] } {
  const seen = new Map<string, number[]>();
  graded.forEach((g, i) => {
    for (const code of new Set(g.entityExtractions.map((e) => currentCode(e.misconceptionId)))) seen.set(code, [...(seen.get(code) ?? []), i]);
  });
  const toPattern = (code: string, at: number[], outOf: number): Pattern[] => {
    const info = errorCodeInfo(code);
    return info ? [{ code, name: info.plain_name, help: info.student_help, outOf, pages: at.map((i) => ({ id: graded[i].gradingId, title: graded[i].topic, when: graded[i].gradedAt })) }] : [];
  };
  const repeating: Pattern[] = [];
  const quiet: Pattern[] = [];
  for (const [code, at] of seen) {
    const recent = at.filter((i) => i < RECENT);
    if (at.length >= 2 && at[0] >= QUIET) quiet.push(...toPattern(code, at, graded.length));
    else if (recent.length >= 2) repeating.push(...toPattern(code, recent, Math.min(RECENT, graded.length)));
  }
  return { repeating: repeating.sort((a, b) => b.pages.length - a.pages.length).slice(0, 3), quiet: quiet.sort((a, b) => b.pages.length - a.pages.length).slice(0, 2) };
}
