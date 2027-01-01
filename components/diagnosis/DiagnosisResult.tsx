'use client';

import { useState } from 'react';
import type { DiagnosisCheck, DiagnosisItem } from '@/types/birdBrains';

interface Props {
  check: DiagnosisCheck;
  onSave: (scores: Record<string, number>) => Promise<void>;
  onDelete: () => Promise<void>;
}

/** One scored page: where to start, each area, and every item beside a box for a person's own score. */
export default function DiagnosisResult({ check, onSave, onDelete }: Props) {
  const [hand, setHand] = useState<Record<string, number>>(check.handScores);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);

  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    setNote('');
    try {
      await job();
      setNote(done);
    } catch {
      setNote('That didn’t work. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const pick = (item: DiagnosisItem, value: string) => {
    const next = { ...hand };
    if (value === '') delete next[item.id];
    else next[item.id] = Number(value);
    setHand(next);
  };

  return (
    <section className="card space-y-6 p-6" aria-labelledby="diagnosis-mode-result">
      <div className="space-y-2">
        <h2 id="diagnosis-mode-result" className="text-2xl font-bold text-slate-900">{check.start ? `Start with ${check.start.name.toLowerCase()}` : 'No clear starting point'}</h2>
        <p className="text-base text-slate-700">{check.start ? check.start.nextStep : 'Nothing on this page stands out as needing work first.'}</p>
        {check.patterns.map((p) => <p key={p} className="text-base text-slate-700">{p}</p>)}
        <p className="text-sm text-slate-600">{check.label || 'No label'} · {check.formName}, version {check.formVersion}. This describes one page. It can’t identify a learning disability.</p>
      </div>

      {check.areas.map((area) => (
        <div key={area.id}>
          <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-slate-900 pb-1 text-lg font-bold text-slate-900">
            {area.name}
            <span className="text-base font-semibold text-slate-700">{area.bandName}{area.score !== null && ` · ${area.score}/${area.maxScore}`}</span>
          </h3>
          <ul className="divide-y divide-slate-200">
            {check.items.filter((i) => i.areaId === area.id).map((item) => (
              <li key={item.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 space-y-1 text-base text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {item.name}: {item.score === null ? 'no score' : `${item.score} of ${item.maxScore}`}
                    {item.check && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900">Check by hand</span>}
                  </p>
                  {item.label && <p>{item.label}.{item.count !== null && ` Found ${item.count} in ${item.outOf}.`}</p>}
                  {item.note && <p className="text-slate-600">{item.note}</p>}
                  {!!item.evidence.length && <p className="break-words text-slate-600">On the page: {item.evidence.join(' · ')}</p>}
                </div>
                <label className="flex items-center gap-2 self-start text-sm font-semibold text-slate-900">
                  Your score
                  <select value={hand[item.id] ?? ''} onChange={(e) => pick(item, e.target.value)} disabled={busy} aria-label={`Your score for ${item.name}`} className="min-h-[2.5rem] rounded-lg border border-slate-300 bg-white px-2 text-base font-normal">
                    <option value="">None</option>
                    {Array.from({ length: item.maxScore + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <details className="text-base text-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900">What Quark read</summary>
        <p className="mt-2 whitespace-pre-wrap break-words">{check.text}</p>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => run(() => onSave(hand), 'Your scores are saved.')} className="btn btn-primary">Save your scores</button>
        {sure ? (
          <button type="button" disabled={busy} onClick={() => run(onDelete, '')} className="btn btn-secondary">Yes, delete this page</button>
        ) : (
          <button type="button" disabled={busy} onClick={() => setSure(true)} className="btn btn-secondary">Delete</button>
        )}
        <p role="status" className="text-sm font-semibold text-slate-700">{note}</p>
      </div>
    </section>
  );
}
