import Link from 'next/link';
import { Flame, HeartHandshake, Lock, Sparkles, Sprout } from 'lucide-react';
import type { Stage2GradingAndAffectOutput } from '@/types/birdBrains';
import { AFFECT_META } from '@/lib/pillars';
import { gradeSummary, points } from '@/lib/scores';
import { MathNumber, MathText } from '@/components/MathText';

export default function AffectCard({ grading }: { grading: Stage2GradingAndAffectOutput }) {
  // affectState is null on the Free plan: show the locked Premium mood & friction callout.
  const affect = grading.affectState ? AFFECT_META[grading.affectState] : null;
  const score = gradeSummary(grading);
  const highFriction = affect !== null && affect.level >= 2;

  return (
    <section className="card overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[1fr_auto]">
        <div className="p-6">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
              <Flame className="h-3.5 w-3.5" aria-hidden /> High Effort Detected
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <Sprout className="h-3.5 w-3.5" aria-hidden /> Growth-Mindset Tone
            </span>
          </div>
          <p className="mt-4 text-lg font-medium leading-relaxed text-slate-800">
            <MathText text={grading.supportiveFramingMessage} />
          </p>
          <p className="mt-2 text-sm text-slate-500">
            <MathText text={grading.topic} />
          </p>

          {affect && highFriction && (
            <div className={`mt-5 flex gap-3 rounded-xl p-3 text-sm ring-1 ${affect.badge}`} role="status">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">Friction level: {affect.label}</p>
                <p className="opacity-90">
                  This one felt tough, and that&apos;s okay. The worksheet below starts with steps already filled in so
                  you can rebuild confidence before going solo.
                </p>
              </div>
            </div>
          )}

          {!affect && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <Lock className="h-3.5 w-3.5 text-indigo-600" aria-hidden />
                  Mood &amp; friction insights (Premium)
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Premium spots when a problem feels frustrating or rushed and adjusts practice steps to match.
                </p>
              </div>
              <Link
                href="/plans"
                className="shrink-0 btn btn-sm btn-primary"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Upgrade
              </Link>
            </div>
          )}
        </div>
        <div className="flex flex-col items-center justify-center gap-3 border-t border-slate-200 bg-slate-50 p-6 md:w-72 md:border-l md:border-t-0">
          <ScoreRing pct={score.graderPct} label={score.questionCount ? 'Grader score' : 'Score'} />
          <dl className="w-full space-y-1 text-sm">
            {score.questionCount > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Answers correct</dt>
                <dd className="font-semibold text-slate-900">
                  <MathNumber value={score.answersPct} suffix="%" />{' '}
                  <span className="font-normal text-slate-500">
                    ({score.answersCorrect} of {score.questionCount})
                  </span>
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-slate-600">Skills score</dt>
              <dd className="font-semibold text-slate-900">
                {points(score.skillsScore)} / {points(score.skillsMax)}{' '}
                <span className="font-normal text-slate-500">points</span>
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-slate-500">
            {score.questionCount > 0 && (
              <>
                <strong className="font-semibold text-slate-600">Grader score:</strong> did each answer check out (6
                of 10), and did you show the key steps (4 of 10).{' '}
              </>
            )}
            <strong className="font-semibold text-slate-600">Skills score:</strong> each question is also worth 10
            points across six skills (pillars); a mistake only costs points in the skill it came from.
          </p>
        </div>
      </div>
    </section>
  );
}

function ScoreRing({ pct, label }: { pct: number; label: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <MathNumber value={pct} suffix="%" className="text-3xl font-bold text-slate-900" />
        <span className="text-xs text-slate-500">{label}</span>
      </div>
    </div>
  );
}
