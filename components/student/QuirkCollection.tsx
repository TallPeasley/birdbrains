'use client';

import { Lock } from 'lucide-react';
import { pillarFor, PILLAR_ORDER } from '@/lib/pillars';
import { checkInfo } from '@/lib/quirks';
import type { PillarCategory, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

const RECENT_DAYS = 14;

type Graded = Pick<Stage2GradingAndAffectOutput, 'gradedAt' | 'pillarQuirks' | 'subject'>;

interface Slot {
  pillar: PillarCategory;
  total: number;
  recent: number;
  first: string | null;
  last: string | null;
  /** A check to aim for, when the quirk is not collected yet. */
  hint: string;
}

/** Each pillar's quirk is one card to collect; every upload that earns it adds one more. */
export function collectQuirks(history: Graded[], now = Date.now()): Slot[] {
  const since = now - RECENT_DAYS * 86_400_000;
  return PILLAR_ORDER.map((pillar) => {
    const slot: Slot = { pillar, total: 0, recent: 0, first: null, last: null, hint: '' };
    for (const g of history) {
      const pq = g.pillarQuirks?.find((p) => p.pillar === pillar);
      if (!pq) continue;
      if (pq.status === 'QUIRK') {
        slot.total += 1;
        const at = g.gradedAt ?? null;
        if (at && Date.parse(at) >= since) slot.recent += 1;
        if (at && (!slot.first || at < slot.first)) slot.first = at;
        if (at && (!slot.last || at > slot.last)) slot.last = at;
      } else if (!slot.hint) {
        const miss = pq.checks.find((c) => c.status !== 'MET');
        slot.hint = (miss && checkInfo(miss.checkId)?.how_to_earn) ?? '';
      }
    }
    return slot;
  });
}

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

export default function QuirkCollection({ history, now }: { history: Graded[]; now?: number }) {
  const slots = collectQuirks(history, now);
  const subjects = [...new Set(history.map((g) => g.subject ?? 'math'))];
  const total = slots.reduce((n, s) => n + s.total, 0);
  const recent = slots.reduce((n, s) => n + s.recent, 0);
  const kinds = slots.filter((s) => s.total > 0).length;
  return (
    <section aria-labelledby="collection-heading">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="collection-heading" className="text-xl">Your quirk collection</h2>
        <p className="text-base text-slate-600">
          {total === 0
            ? 'Earn one by getting most of a pillar’s checks right on an upload.'
            : `${kinds} of 6 collected · ${total} earned in all · ${recent} in the last ${RECENT_DAYS} days`}
        </p>
      </div>
      <ul className="qs-collection">
        {slots.map((s) => {
          const p = pillarFor(s.pillar, subjects);
          const have = s.total > 0;
          return (
            <li key={s.pillar} className={have ? 'is-have' : 'is-locked'} style={{ '--pillar': p.color } as React.CSSProperties}>
              <span className="qs-collection__token" aria-hidden>
                {have ? p.short.charAt(0) : <Lock className="h-5 w-5" />}
              </span>
              <span className="min-w-0">
                <strong className="block">{p.short} quirk</strong>
                {have ? (
                  <span className="block text-sm text-slate-600">
                    Earned {s.total === 1 ? 'once' : `${s.total} times`}
                    {s.recent > 0 ? `, ${s.recent} recently` : ''}. Last on {day(s.last)}.
                  </span>
                ) : (
                  <span className="block text-sm text-slate-600">{s.hint || 'Not collected yet.'}</span>
                )}
              </span>
              {s.recent > 0 && (
                <span className="qs-collection__new" aria-label={`${s.recent} in the last ${RECENT_DAYS} days`}>
                  +{s.recent}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
