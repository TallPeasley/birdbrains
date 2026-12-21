import type { ReactNode } from 'react';
import type { EQAOLevel, ParentProjectionSummary } from '@/types/birdBrains';
import { eqaoDistribution } from '@/lib/projections';
import { MathNumber } from '@/components/MathText';
import { FORECAST_NOTE, forecastScale, isOntarioCourse } from '@/lib/curricula';

/**
 * The achievement forecast, named in the student's own curriculum: EQAO levels in
 * Ontario, the BC proficiency scale, Alberta's provincial standards, Quebec marks, US
 * state test levels, KS2 standards and GCSE / A level grades in England, IB grades, AP
 * scores, or plain score ranges. The backend's four bands (below 60%, 60-69, 70-79,
 * 80+) are the same everywhere; only the names change (see curricula.json).
 */
export default function EqaoForecast({ summary, tag }: { summary: ParentProjectionSummary; tag?: ReactNode }) {
  const scale = forecastScale(summary.course);
  const ontario = isOntarioCourse(summary.course);
  const idxOf = (level: EQAOLevel) => Number(level.split('_')[1]) - 1;
  const title = ontario ? 'EQAO achievement forecast' : `Achievement forecast · ${scale.name}`;
  const level = summary.overallEqaoForecast;
  if (!level) {
    return (
      <section className="card min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          {tag}
        </div>
        <p className="mt-2 text-sm text-slate-600">The forecast uses math work only. It appears after the first graded math page.</p>
      </section>
    );
  }
  const dist = eqaoDistribution(level, summary.eqaoForecastConfidence);
  return (
    <section className="card min-w-0 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        {tag}
      </div>
      <p className="text-sm text-slate-500">Likely math result, based on graded math work.</p>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-bold text-slate-900 sm:text-4xl">
          {scale.labels[idxOf(level)]}
        </span>
        <span className="text-sm font-medium text-slate-500">
          <MathNumber value={summary.eqaoForecastConfidence} suffix="%" /> likely
        </span>
      </div>

      <ul className="mt-5 space-y-3">
        {[...dist].reverse().map((d) => {
          const isForecast = d.level === level;
          const idx = idxOf(d.level);
          return (
            <li key={d.level}>
              <div className="flex items-center justify-between text-sm">
                <span className={isForecast ? 'font-semibold text-slate-900' : 'text-slate-600'}>
                  {scale.labels[idx]}
                  {scale.descriptions && <span className="text-xs text-slate-500"> · {scale.descriptions[idx]}</span>}
                </span>
                <MathNumber value={d.probability} suffix="%" className="text-slate-500" />
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${isForecast ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  style={{ width: `${d.probability}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {!ontario && (
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          {scale.note} {FORECAST_NOTE.replace(' Needs review.', '')}
        </p>
      )}
    </section>
  );
}
