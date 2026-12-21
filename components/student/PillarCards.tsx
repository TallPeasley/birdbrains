import type { PillarBreakdown } from '@/types/birdBrains';
import { PILLAR_ORDER, pillarFor } from '@/lib/pillars';
import { MathNumber, MathText } from '@/components/MathText';
import { TierTag } from '@/components/billing/PlanGate';

export default function PillarCards({ pillars, subject }: { pillars: PillarBreakdown[]; subject?: string }) {
  const sorted = [...pillars].sort((a, b) => PILLAR_ORDER.indexOf(a.pillar) - PILLAR_ORDER.indexOf(b.pillar));
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="eyebrow">Six-pillar breakdown</h2>
        <TierTag feature="error_diagnosis" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((p) => {
          const pct = (p.earnedScore / p.maxScore) * 100;
          const mastered = pct === 100;
          const bar = mastered ? 'bg-emerald-500' : pct >= 70 ? 'bg-indigo-500' : 'bg-rose-500';
          return (
            <article key={p.pillar} className="card flex flex-col p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{pillarFor(p.pillar, subject).short}</h3>
                {mastered ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    Mastered
                  </span>
                ) : p.errorCount > 0 ? (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                    <MathNumber value={p.errorCount} /> error{p.errorCount > 1 ? 's' : ''}
                  </span>
                ) : null}
              </div>
              <p className="latex-math mt-2 text-2xl font-bold text-slate-900">
                <MathNumber value={p.earnedScore} />
                <span className="text-base font-medium text-slate-500">
                  {' / '}
                  <MathNumber value={p.maxScore} />
                </span>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${pillarFor(p.pillar, subject).label} score`}>
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-3 text-sm text-slate-600">
                <MathText text={p.feedback} />
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
