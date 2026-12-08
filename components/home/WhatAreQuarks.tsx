import { PILLARS, PILLAR_ORDER } from '@/lib/pillars';
import type { PillarCategory } from '@/types/birdBrains';
import Reveal from './Reveal';

/**
 * "What are quarks?" A plain explainer for first-timers: the six kinds of mistake
 * (the pillars) as a grid, each with an everyday example. The letters are the six quark
 * flavours (u, d, c, s, t, b) from the Q7 brand mark.
 */
const FLAVOURS = ['u', 'd', 'c', 's', 't', 'b'] as const;

const PLAIN: Record<PillarCategory, { ask: string; example: string }> = {
  CON: { ask: 'Do you get the idea?', example: 'Thinking a bigger denominator means a bigger fraction.' },
  STR: { ask: 'Did you pick the right way in?', example: 'Adding when the question needed a ratio.' },
  PRC: { ask: 'Did you follow the steps?', example: 'Dropping a minus sign halfway through.' },
  FAC: { ask: 'Is the arithmetic right?', example: 'Writing 7 × 8 = 54.' },
  COM: { ask: 'Did you answer what was asked?', example: 'A correct number with no units.' },
  TST: { ask: 'Did you check it makes sense?', example: 'A ball that ends up below the ground.' },
};

export default function WhatAreQuarks() {
  return (
    <section aria-labelledby="quarks-heading">
      <Reveal className="max-w-2xl">
        <p className="boson-eyebrow">New here?</p>
        <h2 id="quarks-heading" className="mt-2 font-display text-3xl font-extrabold tracking-display text-slate-900 sm:text-4xl">
          What are quarks?
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-slate-600">
          Quarks are the tiny building blocks inside everything. Quark does the same with a wrong answer: it breaks the
          mistake into its smallest piece and tells you which of six kinds it is. Each kind is fixed a different way.
        </p>
      </Reveal>

      <div className="boson-cells mt-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {PILLAR_ORDER.map((p, i) => (
          <Reveal key={p} delay={(i % 3) * 90} className="group flex gap-4 p-5 sm:p-6">
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-lg font-semibold text-white shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5"
              style={{ background: PILLARS[p].color }}
              aria-hidden
            >
              {FLAVOURS[i]}
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold tracking-display text-slate-900">{PILLARS[p].short}</p>
              <p className="text-sm font-medium text-slate-700">{PLAIN[p].ask}</p>
              <p className="mt-1.5 text-sm text-slate-500">
                <span className="text-slate-400">e.g.</span> {PLAIN[p].example}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-4">
        <p className="text-sm text-slate-500">
          Quark also points out what you did well in each one. Those are your <span className="font-semibold text-slate-700">quirks</span>.
        </p>
      </Reveal>
    </section>
  );
}
