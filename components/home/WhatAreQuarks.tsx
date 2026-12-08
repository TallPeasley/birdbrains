import { PILLARS, PILLAR_ORDER } from '@/lib/pillars';
import { PILLAR_ICONS } from '@/lib/pillarIcons';
import type { PillarCategory } from '@/types/birdBrains';
import Reveal from './Reveal';

/**
 * "What are quarks?" A plain explainer for first-timers: the six kinds of mistake
 * (the pillars) as a grid, each with its icon and an everyday example.
 */

const PLAIN: Record<PillarCategory, { ask: string; example: string; kind: 'slip' | 'gap' }> = {
  CON: { ask: 'Do you get the idea?', example: 'Thinking a bigger denominator means a bigger fraction.', kind: 'gap' },
  STR: { ask: 'Did you pick the right way in?', example: 'Adding when the question needed a ratio.', kind: 'gap' },
  PRC: { ask: 'Did you follow the steps?', example: 'Dropping a minus sign halfway through.', kind: 'slip' },
  FAC: { ask: 'Is the arithmetic right?', example: 'Writing 7 × 8 = 54.', kind: 'slip' },
  COM: { ask: 'Did you answer what was asked?', example: 'A correct number with no units.', kind: 'slip' },
  TST: { ask: 'Did you check it makes sense?', example: 'A ball that ends up below the ground.', kind: 'gap' },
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
        <p className="mt-3 text-lg leading-relaxed text-slate-600">
          It also tells you if it was a <KindTag kind="slip" /> (a one-off) or a <KindTag kind="gap" /> (something to
          relearn), so a careless mistake never looks like you don’t get it.
        </p>
      </Reveal>

      <div className="boson-cells mt-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {PILLAR_ORDER.map((p, i) => (
          <Reveal key={p} delay={(i % 3) * 90} className="group flex gap-4 p-5 sm:p-6">
            <PillarIcon p={p} />
            <div className="min-w-0">
              <p className="font-display text-lg font-bold tracking-display text-slate-900">{PILLARS[p].short}</p>
              <p className="text-sm font-medium text-slate-700">{PLAIN[p].ask}</p>
              <p className="mt-1.5 text-sm text-slate-500">
                <span className="text-slate-400">e.g.</span> {PLAIN[p].example} <KindTag kind={PLAIN[p].kind} />
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-4">
        <p className="text-sm text-slate-500">
          The same six work for every subject. Quark also points out what you did well in each one. Those are your{' '}
          <span className="font-semibold text-slate-700">quirks</span>.
        </p>
      </Reveal>
    </section>
  );
}

function PillarIcon({ p }: { p: PillarCategory }) {
  const Icon = PILLAR_ICONS[p];
  const c = PILLARS[p].color;
  return (
    <span
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 transition-transform duration-300 group-hover:-translate-y-0.5"
      style={{ color: c, background: `color-mix(in srgb, ${c} 10%, #fff)`, ['--tw-ring-color' as string]: `color-mix(in srgb, ${c} 30%, #fff)` }}
      aria-hidden
    >
      <Icon className="h-5 w-5" />
    </span>
  );
}

function KindTag({ kind }: { kind: 'slip' | 'gap' }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-sm px-1.5 py-[3px] align-[2px] font-mono text-[10.5px] font-semibold uppercase leading-none tracking-[0.06em] ${
        kind === 'gap' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {kind === 'gap' ? 'Real gap' : 'Slip'}
    </span>
  );
}
