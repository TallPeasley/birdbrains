'use client';

import { useRef, useState, type KeyboardEvent } from 'react';

export type MistakeSheet = { id: string; name: string; live: boolean; count: number; rows: { kind: string; mistake: string; help: string }[] };

/** Pick a subject and the paper changes colour. Every sheet is in the HTML; on wider screens they are stacked so the page never jumps. */
export default function SubjectMistakes({ sheets, title, sub }: { sheets: MistakeSheet[]; title: string; sub: string }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const n = sheets.length;
    const next = { ArrowRight: (active + 1) % n, ArrowLeft: (active - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className="qs-section transition-colors duration-300" data-paper={sheets[active].id} aria-labelledby="pillars-by-subject-heading">
      {/* Without JavaScript the tabs can't work, so show every sheet one after another. */}
      <noscript><style>{'.sm-tabs{display:none!important}.sm-sheets{display:block!important}.sm-sheets>*{display:block!important;visibility:visible!important;margin-bottom:2rem}'}</style></noscript>
      <div className="qs-wrap">
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end">
          <h2 id="pillars-by-subject-heading" className="qs-h2">{title}</h2>
          <p className="qs-lede">{sub}</p>
        </div>
        <div role="tablist" aria-label="Subject" onKeyDown={onKey} className="sm-tabs mb-4 mt-10 grid grid-cols-2 gap-x-6 sm:flex sm:flex-wrap sm:gap-x-8">
          {sheets.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`mistakes-tab-${s.id}`}
              aria-selected={i === active}
              aria-controls={`mistakes-${s.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`min-h-[2.75rem] py-2 last:col-span-2 text-left text-lg leading-snug underline-offset-[.4em] ${i === active ? 'font-extrabold underline decoration-[3px]' : 'font-semibold hover:underline'}`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="sm-sheets grid">
          {sheets.map((s, i) => (
            <div
              key={s.id}
              role="tabpanel"
              id={`mistakes-${s.id}`}
              aria-labelledby={`mistakes-tab-${s.id}`}
              tabIndex={i === active ? 0 : -1}
              className={`qs-sheet min-w-0 [grid-area:1/1] ${i === active ? '' : 'hidden md:invisible md:block'}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pb-5">
                <h3 className="qs-h3">{s.name}: {s.count} named mistakes</h3>
                <span className="qs-tag">{s.live ? 'Graded today' : 'Mapped, not graded yet'}</span>
              </div>
              <dl className="qs-rows">
                {s.rows.map((r) => (
                  <div key={r.kind} className="grid gap-x-8 gap-y-1 md:grid-cols-[10rem_1fr] lg:grid-cols-[10rem_5fr_6fr]">
                    <dt>{r.kind}</dt>
                    <dd className="font-bold">{r.mistake}</dd>
                    {r.help && <dd className="[text-wrap:pretty] md:col-start-2 lg:col-start-3">{r.help}</dd>}
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
