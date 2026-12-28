'use client';

import { Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import StudentDashboard from '@/components/student/StudentDashboard';
import { ParentDemo } from '@/components/parent/ParentDashboard';
import { Hand, Ring } from '@/components/site/Hand';
import { demoPersonas } from '@/lib/mockData';
import { IS_LIVE } from '@/lib/api';
import { DemoRoleProvider, showStudentTab } from '@/lib/roleContext';
import { DemoSessionProvider } from '@/lib/session';

const first = (name: string) => name.split(' ')[0];
const STUDENT = first(demoPersonas.student.name);
const PARENT = first(demoPersonas.parent.name);

type View = 'student' | 'parent';
const ROLL = { duration: 550, easing: 'cubic-bezier(.4,0,.15,1)' };

/**
 * How it works: three steps, then the product itself. The student side is the real student dashboard with sample
 * data (as on /demo), so it cannot fall behind it; the parent side is the parent dashboard's sample. They sit side
 * by side, one on screen at a time. Nothing signs in, calls the API or saves.
 */
export default function HowItWorks() {
  const [view, setView] = useState<View>('student');
  const [rolling, setRolling] = useState(false);
  /** The parent sample is dated from today, so it is drawn in the browser, not at build time. */
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const area = useRef<HTMLDivElement>(null);
  const student = useRef<HTMLElement>(null);
  const parent = useRef<HTMLElement>(null);
  const running = useRef<Animation[]>([]);

  // A link to #parent-demo opens on the parent.
  useEffect(() => {
    const read = () => {
      if (location.hash === '#parent-demo') setView('parent');
      if (location.hash === '#student-demo') setView('student');
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  /** Rolls sideways to the other view: the student sits on the left, the parent on the right. */
  function roll(next: View, moveFocus = false) {
    const [from, to] = next === 'parent' ? [student.current, parent.current] : [parent.current, student.current];
    if (next === view || !from || !to || !area.current) return;

    // Where each one is now, so a click halfway through turns round from there.
    const at = (el: HTMLElement) => new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const width = from.offsetWidth;
    const side = next === 'parent' ? 1 : -1;
    const fromAt = at(from);
    const toAt = running.current.length ? at(to) : new DOMMatrixReadOnly([1, 0, 0, 1, side * width, 0]);

    // The next view starts at its top. The old one is held where it was on screen, so nothing moves up or down.
    const top = area.current.getBoundingClientRect().top + scrollY;
    const past = Math.max(0, scrollY - top);

    flushSync(() => { setView(next); setRolling(true); });
    running.current.forEach((a) => a.cancel());
    if (past) scrollTo({ top, behavior: 'instant' });
    if (moveFocus) to.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing = { ...ROLL, duration: still ? 0 : ROLL.duration };
    const y = fromAt.f - past;
    const animations = [
      from.animate({ transform: [`translate(${fromAt.e}px, ${y}px)`, `translate(${-side * width}px, ${y}px)`] }, timing),
      to.animate({ transform: [`translate(${toAt.e}px, ${toAt.f}px)`, 'translate(0px, 0px)'] }, timing),
    ];
    running.current = animations;
    Promise.all(animations.map((a) => a.finished)).then(
      () => { running.current = []; setRolling(false); },
      () => {}, // turned round halfway: the newer roll finishes the job
    );
  }

  /** Links between dashboards stay in the sample instead of going to pages that need an account. */
  function keepHere(e: MouseEvent) {
    const page = (e.target as Element).closest('a')?.getAttribute('href')?.match(/^\/(student|parent|upload)\/?$/)?.[1];
    if (!page) return;
    e.preventDefault();
    if (page === 'parent') return roll('parent', true);
    showStudentTab(page === 'upload' ? 'upload' : 'home');
    roll('student', true);
  }

  return (
    <>
      <header className="qs-pad border-b-2 border-[color:var(--ink)] py-10 sm:py-14">
        <div className="qs-wrap grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
          <h1 className="qs-h1">How Quark works</h1>
          <p className="qs-lede">
            Send a photo of your homework. Quark solves it, finds the mistake and files the page. Here are the steps, then the real
            dashboard to click through.
          </p>
        </div>
      </header>

      <section className="qs-section" aria-labelledby="steps-heading">
        <div className="qs-wrap">
          <h2 id="steps-heading" className="qs-h2 max-w-[14em]">From your bag to your binder</h2>
          <ol className="mt-10 grid gap-y-10 lg:grid-cols-3 lg:gap-y-0 lg:divide-x lg:divide-[color:var(--edge)]">
            <Step n={1} title="Send a page" work={<Hand>y = 2(x + 3)^2 − 9 + 5</Hand>}>
              Take a photo of homework you’ve tried and Quark checks it. Notes, tests and handouts can be saved without a check, as many as you like.
            </Step>
            <Step n={2} title="See where it went wrong" work={<Ring><Hand>y = 2(x + 3)^2 − 9 + 5</Hand></Ring>}>
              Quark solves each question, shows its steps next to yours and marks the line that broke. This one is a procedure slip.
            </Step>
            <Step
              n={3}
              title="Find it filed, and practise"
              work={<><Hand>y = 3(x + 2)^2 −</Hand> <span className="inline-block h-[1em] w-[2em] rounded border-2 border-[color:var(--ink)] align-[-.15em]"><span className="sr-only">blank</span></span> + 1</>}
            >
              Quark works out the subject and puts the page in that binder. You can change it. Math pages with a mistake get a worksheet overnight.
            </Step>
          </ol>
        </div>
      </section>

      {/* The bar sticks only while the sample screens are on the page. */}
      <div ref={area}>
        <div className="sticky top-0 z-20 border-b border-[color:var(--edge)] bg-white">
          <div className="qs-wrap">
            <div className="qs-views" role="group" aria-label="View" data-view={view}>
              <button type="button" aria-pressed={view === 'student'} onClick={() => roll('student')}>Student view</button>
              <button type="button" aria-pressed={view === 'parent'} onClick={() => roll('parent')}>Parent view</button>
            </div>
          </div>
        </div>

        <DemoSessionProvider>
        <DemoRoleProvider role={view} onRole={(next) => roll(next)} onCapture={() => showStudentTab('upload')} onClose={() => showStudentTab('home')}>
        <div className="qs-roll qs-tint" data-rolling={rolling || undefined} onClickCapture={keepHere}>
          <DemoSection
            id="student-demo"
            ref={student}
            on={view === 'student'}
            title={`What ${STUDENT} sees`}
            sub={`This is the real dashboard with sample work in it. Open ${STUDENT}’s latest result to see a mistake explained, or open a binder. Click anything; nothing is saved.`}
            next={`See what ${PARENT} sees`}
            onNext={() => roll('parent', true)}
          >
            <Suspense fallback={<div className="min-h-[34rem]" />}><StudentDashboard /></Suspense>
          </DemoSection>

          <DemoSection
            id="parent-demo"
            ref={parent}
            on={view === 'parent'}
            title={`What ${PARENT} sees`}
            sub="The same work, seen by a parent: progress over time, which strands are solid, where the mistakes come from, and an achievement forecast."
            next={`Back to what ${STUDENT} sees`}
            onNext={() => roll('student', true)}
          >
            {ready && <ParentDemo />}
          </DemoSection>
        </div>
        </DemoRoleProvider>
        </DemoSessionProvider>
      </div>

      {/* NextStep would point back to this page, so this ending has its own buttons. */}
      <section className="qs-pad border-t-2 border-[color:var(--ink)]" aria-labelledby="next-step">
        <div className="qs-wrap flex flex-col gap-8 py-16 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="next-step" className="qs-h2 max-w-[12em]">Ready to try it on real work?</h2>
            <p className="qs-lede mt-5">{IS_LIVE ? 'Create a free account and upload your first photo.' : 'Click through the whole dashboard with sample data.'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            {IS_LIVE && <Link href="/signup" className="qs-btn">Create a free account</Link>}
            <Link href="/demo" className={IS_LIVE ? 'qs-link py-2' : 'qs-btn'}>Open the demo dashboard</Link>
            <Link href="/plans" className="qs-link py-2">Compare plans</Link>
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

function DemoSection({ id, ref, on, title, sub, next, onNext, children }: {
  id: string; ref: Ref<HTMLElement>; on: boolean; title: string; sub: string; next: string; onNext: () => void; children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  // The app screens carry their own h1. Here they sit under this section's h2, so say so to screen readers.
  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    const level = () => box.querySelectorAll('h1').forEach((h) => h.setAttribute('aria-level', '3'));
    level();
    const watch = new MutationObserver(level); // the dashboard draws in later, and changes with its tabs
    watch.observe(box, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);

  return (
    <section id={id} ref={ref} inert={!on} data-on={on} aria-labelledby={`${id}-title`} className="scroll-mt-16 py-10 sm:py-14">
      <div className="qs-wrap">
        <h2 id={`${id}-title`} tabIndex={-1} className="qs-h2 outline-none">{title}</h2>
        <p className="qs-body mt-4">{sub}</p>
      </div>
      {/* The app itself, framed as a screen. Edge to edge on phones so it gets a phone's full width. */}
      <div className="mt-6 sm:mx-auto sm:max-w-[84rem] sm:px-[clamp(1.25rem,5vw,4.5rem)]">
        <div ref={frame} className="qs-demo qs-app border-y-2 border-[color:var(--ink)] px-4 py-5 sm:rounded-lg sm:border-2 sm:p-6">
          {children}
        </div>
      </div>
      <div className="qs-wrap mt-6">
        <button type="button" onClick={onNext} className="qs-link py-2">{next}</button>
      </div>
    </section>
  );
}
