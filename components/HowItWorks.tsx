'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { StudentDemo } from '@/components/student/StudentDashboard';
import { ParentDemo } from '@/components/parent/ParentDashboard';
import { Hand, Ring } from '@/components/site/Hand';
import PlanSwitch from '@/components/site/PlanSwitch';
import { demoPersonas } from '@/lib/mockData';
import { IS_LIVE } from '@/lib/api';
import type { PlanTier } from '@/types/birdBrains';

const first = (name: string) => name.split(' ')[0];
const STUDENT = first(demoPersonas.student.name);
const PARENT = first(demoPersonas.parent.name);

/**
 * How it works, with the product built in: the sample student (Alex) on top and the sample parent (Jordan)
 * below, both drawn from mock data with no sign-in, session or API calls. One plan switch drives both views,
 * so the plans always match.
 */
export default function HowItWorks() {
  const [plan, setPlan] = useState<PlanTier>('premium');

  return (
    <>
      <header className="qs-pad border-b-2 border-[color:var(--ink)] py-10 sm:py-14">
        <div className="qs-wrap grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
          <h1 className="qs-h1">How Quark works</h1>
          <p className="qs-lede">
            {demoPersonas.student.name} uploaded a photo of a quadratics quiz. Here is what {STUDENT} sees, then what {PARENT}, a
            parent, sees. It’s sample data, so click anything. Nothing is saved.
          </p>
        </div>
      </header>

      {/* The bar sticks only while the two sample screens are on the page. */}
      <div>
        <div className="sticky top-0 z-20 border-b border-[color:var(--edge)] bg-white">
          <div className="qs-wrap flex min-h-[4rem] items-center justify-between gap-x-6 py-2">
            <nav className="hidden gap-7 sm:flex" aria-label="Jump to">
              <a href="#student-demo" className="qs-link py-2">Student view</a>
              <a href="#parent-demo" className="qs-link py-2">Parent view</a>
            </nav>
            <div className="flex flex-1 flex-wrap items-center justify-between gap-3 sm:flex-none">
              <span className="font-bold" aria-hidden>Plan</span>
              <PlanSwitch name="sample-plan" label="Plan" value={plan} onChange={setPlan} />
            </div>
          </div>
        </div>

        <DemoSection
          id="student-demo"
          title={`What ${STUDENT} sees`}
          sub="Every step of the quiz is checked. Each mistake is sorted by kind, explained in plain words and turned into practice."
          jump={['#parent-demo', 'Skip to the parent view']}
        >
          <StudentDemo plan={plan} />
        </DemoSection>

        <DemoSection
          id="parent-demo"
          title={`What ${PARENT} sees`}
          sub="The same work, seen by a parent: progress over time, which strands are solid, where the mistakes come from, and an achievement forecast."
          jump={['#student-demo', 'Back to the student view']}
        >
          <ParentDemo plan={plan} />
        </DemoSection>
      </div>

      <section className="qs-section qs-tint" aria-labelledby="steps-heading">
        <div className="qs-wrap">
          <h2 id="steps-heading" className="qs-h2 max-w-[14em]">From a photo to the right practice</h2>
          <p className="qs-lede mt-5">Three steps, shown here with sample work.</p>
          <ol className="qs-sheet mt-10 grid gap-y-10 lg:grid-cols-3 lg:gap-y-0 lg:divide-x lg:divide-[color:var(--edge)]">
            <Step n={1} title="Take a photo" work={<Hand>y = 2(x + 3)^2 − 9 + 5</Hand>}>
              A test, quiz or homework page, handwriting and all.
            </Step>
            <Step n={2} title="Every step is checked" work={<Ring><Hand>y = 2(x + 3)^2 − 9 + 5</Hand></Ring>}>
              Each mistake is sorted into one of six kinds. This one is procedure.
            </Step>
            <Step
              n={3}
              title="Practise what went wrong"
              work={<><Hand>y = 3(x + 2)^2 −</Hand> <span className="inline-block h-[1em] w-[2em] rounded border-2 border-[color:var(--ink)] align-[-.15em]"><span className="sr-only">blank</span></span> + 1</>}
            >
              A worksheet aimed at exactly that mistake.
            </Step>
          </ol>
        </div>
      </section>

      {/* NextStep would point back to this page, so this ending has its own buttons. */}
      <section className="qs-pad border-t-2 border-[color:var(--ink)]" aria-labelledby="next-step">
        <div className="qs-wrap flex flex-col gap-8 py-16 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="next-step" className="qs-h2 max-w-[12em]">Ready to try it on real work?</h2>
            <p className="qs-lede mt-5">{IS_LIVE ? 'Create a free account and upload your first photo.' : 'See what each plan includes.'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            {IS_LIVE && <Link href="/#get-started" className="qs-btn">Create a free account</Link>}
            <Link href="/plans" className={IS_LIVE ? 'qs-link py-2' : 'qs-btn'}>Compare plans</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Step({ n, title, work, children }: { n: number; title: string; work: ReactNode; children: ReactNode }) {
  return (
    <li className="lg:px-8 lg:first:pl-0 lg:last:pr-0">
      <p className="qs-hand whitespace-nowrap py-2 text-[1.35rem] sm:text-[1.6rem] lg:text-[1.35rem] xl:text-[1.6rem]">{work}</p>
      <h3 className="qs-h3 mt-4">{n}. {title}</h3>
      <p className="mt-2 max-w-[26rem]">{children}</p>
    </li>
  );
}

/** Puts back the signed-in app's own type (app/globals.css) inside the public page's .qs styles. */
const APP_TYPE =
  '[font-family:var(--boson-font-body)] text-base font-normal text-slate-900 ' +
  '[&_:is(h1,h2,h3)]:[text-wrap:wrap] [&_:is(h1,h2,h3).font-medium]:!font-medium [&_:is(h1,h2,h3).font-semibold]:!font-semibold ' +
  '[&_:is(h1,h2,h3).font-bold]:!font-bold [&_:is(h1,h2,h3).font-extrabold]:!font-extrabold';

function DemoSection({ id, title, sub, jump, children }: { id: string; title: string; sub: string; jump: [href: string, label: string]; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  // The app screens carry their own h1. Here they sit under this section's h2, so say so to screen readers.
  useEffect(() => {
    frame.current?.querySelectorAll('h1').forEach((h) => h.setAttribute('aria-level', '3'));
  });

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16 py-10 sm:py-14">
      <div className="qs-wrap">
        <h2 id={`${id}-title`} className="qs-h2">{title}</h2>
        <p className="qs-body mt-4">{sub}</p>
        <a href={jump[0]} className="qs-link mt-1 inline-block py-2 sm:hidden">{jump[1]}</a>
      </div>
      {/* The app itself, framed as a screen. Edge to edge on phones so it gets a phone's full width. */}
      <div className="mt-6 sm:mx-auto sm:max-w-[84rem] sm:px-[clamp(1.25rem,5vw,4.5rem)]">
        <div ref={frame} className={`border-y-2 border-[color:var(--ink)] overflow-x-auto bg-slate-50 px-4 py-5 sm:rounded-lg sm:border-2 sm:p-6 ${APP_TYPE}`}>
          {children}
        </div>
      </div>
    </section>
  );
}
