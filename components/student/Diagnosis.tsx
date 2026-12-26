'use client';

import { useEffect, useRef, useState } from 'react';
import AffectCard from '@/components/student/AffectCard';
import PillarCards from '@/components/student/PillarCards';
import SheetPhoto from '@/components/student/SheetPhoto';
import StepDiagnostics from '@/components/student/StepDiagnostics';
import { PillarQuirks } from '@/components/student/Quirks';
import { MathText } from '@/components/MathText';
import { codePillar, mistakeName, uniqueMistakes } from '@/lib/errorCodes';
import { pillarFor, PILLAR_ORDER } from '@/lib/pillars';
import type { PillarCategory, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

export function formatWhen(iso?: string): string {
  const d = new Date(iso ?? '');
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString(undefined, {
        month: 'short', day: 'numeric',
        ...(d.getFullYear() === new Date().getFullYear() ? { hour: 'numeric', minute: '2-digit' } : { year: 'numeric' }),
      });
}

const points = (n: number) => String(Math.round(n * 10) / 10);

type Part = 'lines' | 'skills' | 'quirks' | 'fix';

/**
 * One checked upload: the page on the left, what Quark found on the right, and the detail one tap below.
 * `fresh` is an upload that has just been checked: the page lands and its findings open out from it.
 */
export default function Diagnosis({ grading: g, fresh = false, own, newQuirks, onPractise, filed, fix }: {
  grading: Stage2GradingAndAffectOutput;
  fresh?: boolean;
  own: boolean;
  newQuirks?: Set<PillarCategory>;
  onPractise?: () => void;
  /** Which binder it is in and a way to move it, for the student's own uploads. */
  filed?: React.ReactNode;
  /** Ways to correct a misread page, for the student's own uploads. */
  fix?: React.ReactNode;
}) {
  const [part, setPart] = useState<Part>('lines');
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (fresh) title.current?.focus({ preventScroll: true });
  }, [fresh]);

  const mistakes = uniqueMistakes(g.entityExtractions);
  const pillars = PILLAR_ORDER.map((k) => g.pillarBreakdowns.find((b) => b.pillar === k)).filter((b) => b !== undefined);
  const parts: [Part, string][] = [
    ['lines', 'Line by line'],
    ['skills', 'Six skills'],
    ['quirks', 'Quirks'],
    ...(fix ? [['fix', 'Something read wrong?'] as [Part, string]] : []),
  ];

  return (
    <article className="qs-diagnosis" data-fresh={fresh || undefined} aria-labelledby="diagnosis-title">
      <div className="qs-diagnosis__top">
        <SheetPhoto grading={g} draw={fresh} />
        <div className="qs-diagnosis__found">
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <p role={fresh ? 'status' : undefined} className="text-slate-600">
                {fresh ? 'Just checked' : `Checked ${formatWhen(g.gradedAt)}`}
              </p>
              <h2 id="diagnosis-title" ref={title} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">{g.topic || 'Your upload'}</h2>
            </div>
            <p className="qs-score">
              <strong>{points(g.totalScore)}</strong> out of {points(g.maxPossibleScore)}
            </p>
          </header>
          {filed}

          <section aria-labelledby="found-title">
            <h3 id="found-title" className="text-lg font-extrabold">
              {mistakes.length === 0 ? 'No mistakes found' : mistakes.length === 1 ? 'One thing went wrong' : `${mistakes.length} things went wrong`}
            </h3>
            {mistakes.length > 0 && (
              <ol className="qs-found">
                {mistakes.map((m) => {
                  const pillar = codePillar(m.misconceptionId);
                  return (
                    <li key={m.misconceptionId}>
                      <strong>{mistakeName(m.misconceptionId)}{m.count > 1 ? `, ${m.count} times` : ''}</strong>
                      {pillar && <span className="text-slate-600"> · {pillarFor(pillar, g.subject).short}</span>}
                      <span className="block"><MathText text={m.description} /></span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {g.supportiveFramingMessage && <p><MathText text={g.supportiveFramingMessage} /></p>}

          <ul className="qs-skillbars" aria-label="Score for each skill">
            {pillars.map((b) => {
              const p = pillarFor(b.pillar, g.subject);
              return (
                <li key={b.pillar}>
                  <span>{p.short}</span>
                  <span className="qs-skillbars__bar" aria-hidden>
                    <i style={{ width: `${b.maxScore ? (b.earnedScore / b.maxScore) * 100 : 0}%`, background: p.color }} />
                  </span>
                  <span className="tabular-nums">{points(b.earnedScore)}/{points(b.maxScore)}</span>
                </li>
              );
            })}
          </ul>

          {onPractise && (
            <button type="button" onClick={onPractise} className="btn btn-primary self-start">Practise this</button>
          )}
        </div>
      </div>

      <div className="qs-parts" role="group" aria-label="More about this upload">
        {parts.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={part === id} onClick={() => setPart(id)}>{label}</button>
        ))}
      </div>
      {part === 'lines' && <StepDiagnostics grading={g} />}
      {part === 'skills' && <PillarCards pillars={g.pillarBreakdowns} subject={g.subject} />}
      {part === 'quirks' && (
        <div className="space-y-5">
          <PillarQuirks
            pillars={g.pillarQuirks}
            heading={own ? 'Your quirks and antiquirks on this upload' : 'Quirks and antiquirks on this upload'}
            newPillars={newQuirks}
            subject={g.subject}
            own={own}
          />
          <AffectCard grading={g} />
        </div>
      )}
      {part === 'fix' && fix}
    </article>
  );
}
