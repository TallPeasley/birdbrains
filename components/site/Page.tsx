import Link from 'next/link';
import type { ReactNode } from 'react';
import { pageMeta } from './meta';

/** Building blocks for the public pages. Long text sits on plain white; squared paper is for headlines and working. */

export { pageMeta };
export type Plan = 'Free' | 'Premium' | 'Max';

export function PageHead({ title, lede, children }: { title: string; lede: string; children?: ReactNode }) {
  return (
    <header className="qs-head qs-pad">
      <div className="qs-wrap">
        <h1 className="qs-h1">{title}</h1>
        <p className="qs-lede mt-6">{lede}</p>
        {children && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">{children}</div>}
      </div>
    </header>
  );
}

/** `split` puts the heading beside the content on wide screens; otherwise it sits above. `tint` uses the page's paper colour. */
export function Section({ id, anchor, title, sub, split, tint, children }: { id: string; anchor?: string; title: string; sub?: ReactNode; split?: boolean; tint?: boolean; children: ReactNode }) {
  return (
    <section id={anchor} aria-labelledby={id} className={`qs-section${tint ? ' qs-tint' : ''}`}>
      <div className={`qs-wrap${split ? ' qs-split' : ''}`}>
        <div>
          <h2 id={id} className="qs-h2 max-w-[16em]">{title}</h2>
          {sub && <div className="qs-lede mt-5">{sub}</div>}
        </div>
        <div className={split ? undefined : 'mt-10'}>{children}</div>
      </div>
    </section>
  );
}

/** One ruled row: what it is, which plan has it, and what it does. Put rows inside <div className="qs-rows">. */
export function Row({ title, plan, as: As = 'div', children }: { title: string; plan?: ReactNode; as?: 'div' | 'li'; children: ReactNode }) {
  return (
    <As>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="qs-h3">{title}</h3>
        {plan && <span className="qs-tag">{plan}</span>}
      </div>
      <div className="qs-body mt-2">{children}</div>
    </As>
  );
}

/** The end of an inner page: the sample again, and one or two related pages. */
export function NextStep({ title, links }: { title: string; links: [href: string, label: string][] }) {
  return (
    <section className="qs-pad border-t-2 border-[color:var(--ink)]" aria-labelledby="next-step">
      <div className="qs-wrap flex flex-col gap-8 py-16 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="next-step" className="qs-h2 max-w-[12em]">{title}</h2>
        <div className="flex shrink-0 flex-wrap items-center gap-x-7 gap-y-4">
          <Link href="/how-it-works" className="qs-btn">Try the sample</Link>
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="qs-link py-2">{label}</Link>
          ))}
        </div>
      </div>
    </section>
  );
}
