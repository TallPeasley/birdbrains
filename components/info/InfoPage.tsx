import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import SectionIndex from '@/components/boson/SectionIndex';
import Reveal from '@/components/home/Reveal';
import { EXPLORE } from '@/lib/exploreLinks';

/** Building blocks for the detail pages (Subjects, Families, Schools, Privacy). */

export function InfoHero({ eyebrow, title, lede, children }: { eyebrow: string; title: ReactNode; lede: string; children?: ReactNode }) {
  return (
    <header className="max-w-3xl pt-4 sm:pt-10">
      <p className="hero-rise boson-eyebrow">{eyebrow}</p>
      <h1
        className="hero-rise mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-display text-slate-900 sm:text-5xl"
        style={{ ['--d' as string]: '80ms' }}
      >
        {title}
      </h1>
      <p className="hero-rise mt-5 text-lg leading-relaxed text-slate-600" style={{ ['--d' as string]: '160ms' }}>
        {lede}
      </p>
      {children && (
        <div className="hero-rise mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={{ ['--d' as string]: '240ms' }}>
          {children}
        </div>
      )}
    </header>
  );
}

export function InfoSection({ id, n, title, sub, children }: { id: string; n: number; title: string; sub?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <Reveal className="max-w-2xl">
        <SectionIndex n={n} />
        <h2 id={id} className="mt-2 font-display text-3xl font-extrabold tracking-display text-slate-900">
          {title}
        </h2>
        {sub && <p className="mt-2 text-slate-600">{sub}</p>}
      </Reveal>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export type Plan = 'Free' | 'Premium' | 'Max';

export function PlanTag({ plan }: { plan: Plan }) {
  return <span className={`boson-badge ${plan === 'Free' ? 'boson-badge--ok' : 'boson-badge--accent'}`}>{plan}</span>;
}

/** A feature card: icon, title, plan, body and optional bullet points. */
export function FeatureCard({
  icon: Icon,
  title,
  plan,
  status,
  body,
  points,
  delay = 0,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  plan?: Plan;
  status?: string;
  body: string;
  points?: string[];
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className="card flex flex-col p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex gap-1.5">
          {status && <span className="boson-badge">{status}</span>}
          {plan && <PlanTag plan={plan} />}
        </span>
      </div>
      <h3 className="mt-4 font-display text-lg font-bold tracking-display text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
      {points && (
        <ul className="mt-4 space-y-2">
          {points.map((pt) => (
            <li key={pt} className="flex gap-2 text-sm text-slate-600">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden />
              {pt}
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

/** The grid of detail pages. `current` leaves out the page you are on. */
export function ExploreGrid({ current, title = 'Explore Quark', n }: { current?: string; title?: string; n?: number }) {
  const links = EXPLORE.filter((l) => l.href !== current);
  return (
    <section aria-labelledby="explore-heading">
      <Reveal className="max-w-2xl">
        {n !== undefined && <SectionIndex n={n} />}
        <h2 id="explore-heading" className="mt-2 font-display text-3xl font-extrabold tracking-display text-slate-900">
          {title}
        </h2>
      </Reveal>
      <div className="boson-cells mt-8 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(({ href, title: t, body, icon: Icon }, i) => (
          <Reveal key={href} delay={(i % 3) * 80} className={`group ${spanLast(links.length, i)}`}>
            <Link href={href} className="flex h-full flex-col p-5 transition-colors hover:bg-indigo-50/40 sm:p-6">
              <span className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" aria-hidden />
              </span>
              <span className="mt-4 font-display text-lg font-bold tracking-display text-slate-900">{t}</span>
              <span className="mt-1 text-sm text-slate-600">{body}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** Stretch the last cell so a hairline grid never ends on an empty grey gap (2 and 3 columns). */
function spanLast(count: number, i: number): string {
  if (i !== count - 1) return '';
  const two = count % 2 === 1 ? 'sm:col-span-2' : '';
  const three = count % 3 === 2 ? 'lg:col-span-2' : count % 3 === 1 ? 'lg:col-span-3' : 'lg:col-span-1';
  return `${two} ${three}`.trim();
}

export function pageMeta(path: string, title: string, description: string) {
  return {
    title: `${title} · Quark`,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: 'Quark by Boson', title: `${title} · Quark`, description, url: path },
  };
}
