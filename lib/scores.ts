// The two scores on a result (Maalik, 2026-12-01, after Kelsey's feedback):
//  * Grader score: did the answers check out, and were the key steps shown. Each question
//    is worth 10: 6 for an answer that checks out + 4 for key steps shown. Same rule as
//    backend/birdbrains/scores.py, which sends graderScore; this file fills it in for demo
//    data and older responses that don't have it.
//  * Skills score: the pillar points (2/2/2/2/1/1 per maths question), totalScore.
import type { QuestionDiagnostic, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

export const QUESTION_POINTS = 10;
export const ANSWER_POINTS = 6;
export const WORK_POINTS = QUESTION_POINTS - ANSWER_POINTS;
/** Skills-score points per pillar on one maths question (backend pipeline.PILLAR_MAX). */
export const PILLAR_POINTS = { CON: 2, STR: 2, PRC: 2, FAC: 2, COM: 1, TST: 1 } as const;

const STEP_CREDIT: Record<string, number> = { PRESENT: 1, EQUIVALENT_METHOD: 1, PRESENT_WITH_ERROR: 0.5, MISSING: 0 };

function isBlank(q: QuestionDiagnostic): boolean {
  return q.stepDiagnostics.length === 0 || q.entityExtractions.some((e) => e.misconceptionId === 'TST_BLANK');
}

export function answerCorrect(q: QuestionDiagnostic): boolean {
  if (q.answerCorrect !== undefined) return q.answerCorrect;
  return !isBlank(q) && q.finalAnswerVerification.satisfiesInitialQuestion;
}

export function questionGraderScore(q: QuestionDiagnostic): number {
  if (q.graderScore !== undefined && q.graderMax) return q.graderScore;
  if (isBlank(q)) return 0;
  const right = answerCorrect(q);
  if (q.keyStepChecks.length === 0) return right ? QUESTION_POINTS : 0;
  const shown = q.keyStepChecks.reduce((n, c) => n + (STEP_CREDIT[c.status] ?? 0), 0) / q.keyStepChecks.length;
  return Math.round(((right ? ANSWER_POINTS : 0) + WORK_POINTS * shown) * 100) / 100;
}

export interface GradeSummary {
  /** Grader score as a percent, 0-100 (the headline). */
  graderPct: number;
  graderScore: number;
  graderMax: number;
  answersCorrect: number;
  questionCount: number;
  /** Answers that check out, as a percent. */
  answersPct: number;
  /** Skills score (pillar points). */
  skillsScore: number;
  skillsMax: number;
  skillsPct: number;
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** Both scores for a result. Falls back to the skills score alone when a grading has no
 *  per-question analyses (very old gradings). */
export function gradeSummary(
  g: Pick<
    Stage2GradingAndAffectOutput,
    'totalScore' | 'maxPossibleScore' | 'graderScore' | 'graderMax' | 'answersCorrect' | 'questionCount' | 'questionAnalyses'
  >,
): GradeSummary {
  const qs = g.questionAnalyses ?? [];
  let graderScore: number;
  let graderMax: number;
  let answersCorrect: number;
  let questionCount: number;
  if (g.graderMax) {
    graderScore = g.graderScore ?? 0;
    graderMax = g.graderMax;
    answersCorrect = g.answersCorrect ?? 0;
    questionCount = g.questionCount ?? qs.length;
  } else if (qs.length > 0) {
    graderScore = Math.round(qs.reduce((n, q) => n + questionGraderScore(q), 0) * 100) / 100;
    graderMax = QUESTION_POINTS * qs.length;
    answersCorrect = qs.filter(answerCorrect).length;
    questionCount = qs.length;
  } else {
    // No per-question data: the skills score is all there is.
    graderScore = g.totalScore;
    graderMax = g.maxPossibleScore;
    answersCorrect = 0;
    questionCount = 0;
  }
  return {
    graderPct: pct(graderScore, graderMax),
    graderScore,
    graderMax,
    answersCorrect,
    questionCount,
    answersPct: pct(answersCorrect, questionCount),
    skillsScore: g.totalScore,
    skillsMax: g.maxPossibleScore,
    skillsPct: pct(g.totalScore, g.maxPossibleScore),
  };
}

/** "45 / 50" with up to one decimal. */
export function points(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
