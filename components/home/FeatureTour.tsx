'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronRight,
  History,
  Layers,
  Presentation,
  Check,
  CheckCircle2,
  EyeOff,
  MapPinOff,
  Minus,
  ScanSearch,
  Sparkles,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { PILLARS, PILLAR_ORDER } from '@/lib/pillars';
import type { PillarCategory } from '@/types/birdBrains';
import PillarBadge from '@/components/PillarBadge';
import { MathText } from '@/components/MathText';
import { fx, useReducedMotion } from './motion';

/**
 * The home page feature tour. On large screens the text scrolls past while a sticky
 * stage on the right plays one scene per chapter, Apple product-page style. On phones
 * each chapter shows its own scene inline and plays it once it scrolls into view.
 * Every scene is drawn from the app's real pieces (pillars, quirk checks, worksheet
 * stages, forecast scale); the numbers in them are sample data, and say so.
 */

type Chapter = { key: string; kicker: string; title: string; body: string; points: string[] };

const CHAPTERS: Chapter[] = [
  {
    key: 'capture',
    kicker: 'Capture',
    title: 'Snap the page. Handwriting and all.',
    body: 'Take a photo of a marked test, quiz or homework page with any phone. Quark checks it is sharp enough to read before anything else happens.',
    points: ['Names masked before the page is read', 'Location and camera data stripped', 'Photos deleted after 90 days'],
  },
  {
    key: 'diagnose',
    kicker: 'Diagnose',
    title: 'Every line of working, checked.',
    body: 'Quark reads each step, not just the final answer. When one early mistake carries through, the steps after it still get credit for being done right.',
    points: ['Step-by-step, in your curriculum and grade', 'Plain-language notes on each mistake'],
  },
  {
    key: 'sort',
    kicker: 'Sort',
    title: 'Six pillars. Slip or real gap.',
    body: 'Each mistake lands in one of six pillars and is marked as a one-off slip or a real gap. A careless sign error never looks like a missing concept.',
    points: ['48 error codes behind the six pillars', 'The same six for every subject'],
  },
  {
    key: 'quirks',
    kicker: 'Quirks',
    title: 'Credit for what went right, too.',
    body: 'Every pillar has four checks, 24 in all. Meet most of a pillar’s checks and you earn its quirk. Miss most of them and it shows as an antiquirk to work on.',
    points: ['Quirks build up across uploads', 'New ones are flagged the moment you earn them'],
  },
  {
    key: 'worksheet',
    kicker: 'Worksheet',
    title: 'A worksheet built from your mistakes.',
    body: 'Every upload with a mistake gets its own worksheet, made overnight. It starts from your own line of working, walks you through the fix, then hands you a fresh problem to solve alone.',
    points: [
      'Step 1 shows what you wrote next to the right way',
      'Step 2 has you fill in the fix, checked as you go',
      'Step 3 gives you a new problem to try on your own',
      'Then extra practice from easy to hard, or print it as a PDF',
    ],
  },
  {
    key: 'textbook',
    kicker: 'Textbook assist',
    title: 'Stuck on homework? Hints, not answers.',
    body: 'Send pages from your textbook or a PDF booklet. Quark finds each problem and gives hints one at a time, so you try every step yourself before seeing the next.',
    points: ['Up to 10 pages or screenshots at once', 'Ends with a way to check your own answer', 'Included with Max'],
  },
  {
    key: 'portal',
    kicker: 'Portal',
    title: 'Everything in one place.',
    body: 'The student portal opens on today’s worksheet. From there, grade a photo of handwritten work, turn a teacher’s slides into practice, or get help with textbook pages.',
    points: ['Upload history with every past diagnosis', 'A meter shows uploads left this month', 'Works on any phone, and on a computer with a QR code to your phone'],
  },
  {
    key: 'progress',
    kicker: 'Progress',
    title: 'Parents and teachers see it too.',
    body: 'Parents link with an 8-character code and see a forecast named in your own curriculum, like EQAO levels in Ontario. Teachers see where the whole class is slipping, pillar by pillar.',
    points: ['Forecasts and class reports on Premium and Max', 'Works with Google Classroom (beta)'],
  },
];

export default function FeatureTour() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<boolean[]>(() => CHAPTERS.map(() => false));
  const rootRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  // Which chapter sits in the middle band of the screen drives the sticky stage.
  useEffect(() => {
    const els = chapterRefs.current.filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const centre = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    const inView = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).map((e) => Number((e.target as HTMLElement).dataset.i));
        if (hit.length) setSeen((s) => s.map((v, i) => v || hit.includes(i)));
      },
      { threshold: 0.25 },
    );
    els.forEach((el) => {
      centre.observe(el);
      inView.observe(el);
    });
    return () => {
      centre.disconnect();
      inView.disconnect();
    };
  }, []);

  // Progress rail: how far through the tour we are, as a CSS variable (no re-render on scroll).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const mid = window.innerHeight / 2;
      const p = (mid - r.top) / Math.max(1, r.height);
      el.style.setProperty('--tour-p', String(Math.min(1, Math.max(0, p))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // With reduced motion every scene is drawn in its finished state from the start.
  const isOn = (i: number, inline: boolean) => reduced || (inline ? seen[i] : active === i);

  return (
    <div ref={rootRef} className="tour relative lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14 xl:gap-20">
      {/* ── Chapters (scrolling text) ── */}
      <div className="relative">
        {/* Progress rail, desktop only */}
        <div className="tour-rail absolute bottom-0 left-0 top-0 hidden w-px bg-slate-200 lg:block" aria-hidden>
          <div className="tour-rail__fill absolute inset-x-0 top-0 bg-indigo-600" />
        </div>
        {CHAPTERS.map((c, i) => (
          <article
            key={c.key}
            ref={(el) => {
              chapterRefs.current[i] = el;
            }}
            data-i={i}
            aria-labelledby={`tour-${c.key}`}
            className={`tour-chapter py-10 first:pt-6 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center lg:py-16 lg:pl-10 ${
              active === i ? 'is-active' : ''
            }`}
          >
            <p className="boson-coord flex items-center gap-2 text-indigo-700">
              <span className="tour-chapter__dot hidden lg:inline-block" aria-hidden />
              {String(i + 1).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')} · {c.kicker.toUpperCase()}
            </p>
            <h3
              id={`tour-${c.key}`}
              className="mt-3 max-w-md font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-display text-slate-900 sm:text-4xl"
            >
              {c.title}
            </h3>
            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">{c.body}</p>
            <ul className="mt-5 max-w-md space-y-2">
              {c.points.map((pt) => (
                <li key={pt} className="flex gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden />
                  {pt}
                </li>
              ))}
            </ul>
            {/* Phones and tablets: the scene sits right under its text. */}
            <div className="mt-8 lg:hidden">
              <Stage>
                <Scene index={i} on={isOn(i, true)} />
              </Stage>
            </div>
          </article>
        ))}
      </div>

      {/* ── Sticky stage, desktop only ── */}
      <div className="hidden lg:block" aria-hidden>
        <div className="sticky top-[calc(var(--boson-header-h)+2.5rem)] py-6">
          <Stage tall>
            <div className="grid h-full">
              {CHAPTERS.map((c, i) => (
                <div
                  key={c.key}
                  className={`tour-layer [grid-area:1/1] ${active === i ? 'is-on' : ''}`}
                >
                  <Scene index={i} on={isOn(i, false)} />
                </div>
              ))}
            </div>
          </Stage>
          <div className="mt-4 flex items-center justify-center gap-2">
            {CHAPTERS.map((c, i) => (
              <span
                key={c.key}
                className={`h-1.5 rounded-full transition-all duration-500 ${active === i ? 'w-6 bg-indigo-600' : 'w-1.5 bg-slate-300'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The framed blueprint panel every scene plays in. */
function Stage({ children, tall = false }: { children: React.ReactNode; tall?: boolean }) {
  return (
    <div className="relative">
      <div className="boson-blueprint absolute -inset-3 rounded-[1.25rem] border border-line sm:-inset-4" aria-hidden />
      <div
        className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_30px_60px_-30px_rgba(15,23,42,0.35)] sm:p-7 ${
          tall ? 'h-[min(560px,calc(100vh-var(--boson-header-h)-8rem))] min-h-[460px]' : ''
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function Scene({ index, on }: { index: number; on: boolean }) {
  switch (CHAPTERS[index].key) {
    case 'capture':
      return <CaptureScene on={on} />;
    case 'diagnose':
      return <DiagnoseScene on={on} />;
    case 'sort':
      return <SortScene on={on} />;
    case 'quirks':
      return <QuirksScene on={on} />;
    case 'worksheet':
      return <WorksheetScene on={on} />;
    case 'textbook':
      return <TextbookScene on={on} />;
    case 'portal':
      return <PortalScene on={on} />;
    default:
      return <ProgressScene on={on} />;
  }
}

function SceneHead({ icon: Icon, label, tag }: { icon: typeof Camera; label: string; tag?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-white">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        {label}
      </span>
      {tag && <span className="boson-coord">{tag}</span>}
    </div>
  );
}

/* ── 1. Capture ─────────────────────────────────────────────────────────── */

const HANDWRITING = ['h = −5t² + 20t + 1', 't = b ÷ 2a = 20 ÷ −10 = −2', 'h = −5(−2)² + 20(−2) + 1', 'h = −59 m'];

function CaptureScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={Camera} label="Photo check" tag="SAMPLE" />
      <div className="relative mx-auto mt-5 flex w-full max-w-md flex-1 items-center">
        {/* The page being photographed */}
        <div {...fx(on, 0, 'tour-paper relative w-full overflow-hidden rounded-lg border border-slate-200 bg-[#fffdf7] p-5 shadow-md sm:p-6')}>
          <div className="flex items-center gap-2 border-b border-dashed border-slate-300 pb-2 text-xs text-slate-500">
            <span>Name:</span>
            <span className="relative inline-block">
              <span className="font-serif text-base italic text-slate-700">Jordan Ramirez</span>
              <span {...fx(on, 900, 'tour-mask absolute inset-0 -mx-1 rounded-sm bg-slate-900')} />
            </span>
            <span className="ml-auto font-mono">Quiz 4</span>
          </div>
          <div className="mt-3 space-y-2 sm:space-y-3">
            {HANDWRITING.map((l) => (
              <p key={l} className="font-serif text-[15px] italic text-slate-700 sm:text-lg">
                {l}
              </p>
            ))}
          </div>
          {/* Scan line sweeping down the page */}
          <span className={`tour-scan pointer-events-none absolute inset-x-0 top-0 h-16 ${on ? 'is-on' : ''}`} style={{ ['--scan-h' as string]: '320px' }} />
          {/* Viewfinder corners */}
          {['left-1 top-1 border-l-2 border-t-2', 'right-1 top-1 border-r-2 border-t-2', 'bottom-1 left-1 border-b-2 border-l-2', 'bottom-1 right-1 border-b-2 border-r-2'].map(
            (pos, i) => (
              <span key={pos} {...fx(on, 150 + i * 60, `absolute h-5 w-5 rounded-[3px] border-indigo-500 ${pos}`)} />
            ),
          )}
        </div>
      </div>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {[
          { icon: ScanSearch, t: 'Sharp enough to read', d: 600 },
          { icon: EyeOff, t: 'Name masked', d: 1000 },
          { icon: MapPinOff, t: 'Location data removed', d: 1200 },
          { icon: Timer, t: 'Deleted after 90 days', d: 1400 },
        ].map(({ icon: Icon, t, d }) => (
          <li key={t} {...fx(on, d, 'flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800')}>
            <Icon className="h-4 w-4 shrink-0" aria-hidden /> {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── 2. Diagnose ────────────────────────────────────────────────────────── */

const DIAG_STEPS: { line: string; ok: boolean; note?: string; pillar?: PillarCategory; kind?: 'slip' | 'gap' }[] = [
  { line: 't = \\frac{b}{2a} = \\frac{20}{-10} = -2', ok: false, pillar: 'PRC', kind: 'gap', note: 'The vertex is at −b ÷ 2a.' },
  { line: 'h = -5(-2)^2 + 20(-2) + 1', ok: true, note: 'Correct from step 1' },
  { line: 'h = -20 - 40 + 1 = -59', ok: true, note: 'Correct from step 1' },
  { line: 'h_{\\text{max}} = -59 \\text{ m}', ok: false, pillar: 'TST', kind: 'slip', note: 'A height below the ground is a sign to check.' },
];

function DiagnoseScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={ScanSearch} label="Math · Quadratics" tag="SAMPLE" />
      <p {...fx(on, 0, 'mt-4 text-sm font-medium text-slate-800')}>A ball’s height is h = −5t² + 20t + 1 metres. Find its maximum height.</p>
      <ol className="mt-4 space-y-2">
        {DIAG_STEPS.map((s, i) => (
          <li
            key={i}
            {...fx(
              on,
              250 + i * 320,
              `rounded-xl border px-3 py-2.5 ${s.ok ? 'border-slate-200' : 'border-rose-200 bg-rose-50/60'}`,
            )}
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-400">{i + 1}</span>
              <span className="flex-1 text-sm text-slate-900">
                <MathText text={s.line} mode="math" />
              </span>
              <span {...fx(on, 450 + i * 320, 'tour-pop')}>
                {s.ok ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-label="Correct" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" aria-label="Mistake" />
                )}
              </span>
            </div>
            {s.ok ? (
              <p className="mt-0.5 pl-6 text-xs text-emerald-700">{s.note}</p>
            ) : (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-6 text-xs">
                {s.pillar && <PillarBadge pillar={s.pillar} />}
                <KindTag kind={s.kind!} />
                <span className="text-slate-600">{s.note}</span>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div {...fx(on, 1700, 'mt-auto pt-4')}>
        <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900 ring-1 ring-indigo-200">
          <span className="font-semibold">Next practice:</span> finding the vertex, then checking it makes sense.
        </div>
      </div>
    </div>
  );
}

function KindTag({ kind }: { kind: 'slip' | 'gap' }) {
  return (
    <span
      className={`whitespace-nowrap rounded-sm px-1.5 py-[3px] font-mono text-[10.5px] font-semibold uppercase leading-none tracking-[0.06em] ${
        kind === 'gap' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {kind === 'gap' ? 'Real gap' : 'Slip'}
    </span>
  );
}

/* ── 3. Sort into pillars ───────────────────────────────────────────────── */

const SORTED: Record<PillarCategory, { text: string; subject: string; kind: 'slip' | 'gap' }> = {
  CON: { text: 'Water moves into the cell', subject: 'Biology', kind: 'gap' },
  STR: { text: 'Read the mole ratio as 2 : 1', subject: 'Chemistry', kind: 'gap' },
  PRC: { text: 'Dropped the minus in −b ÷ 2a', subject: 'Math', kind: 'gap' },
  FAC: { text: '25 × 4 written as 1000', subject: 'Physics', kind: 'slip' },
  COM: { text: 'Answer given without units', subject: 'Chemistry', kind: 'slip' },
  TST: { text: 'Never checked a negative height', subject: 'Math', kind: 'slip' },
};

function SortScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={Sparkles} label="Sorted into six pillars" tag="SAMPLE" />
      <div className="mt-5 grid flex-1 content-center grid-cols-2 gap-2.5 sm:grid-cols-3">
        {PILLAR_ORDER.map((p, i) => {
          const m = SORTED[p];
          return (
            <div key={p} {...fx(on, i * 70, 'flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-2.5')}>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PILLARS[p].color }} aria-hidden />
                <span className="truncate text-xs font-semibold text-slate-800">{PILLARS[p].short}</span>
              </div>
              {/* The mistake "drops" into its pillar */}
              <div {...fx(on, 500 + i * 160, 'tour-drop mt-2 rounded-lg border bg-white p-2 shadow-sm')} style={{ ['--d' as string]: `${500 + i * 160}ms`, borderColor: `${PILLARS[p].color}55` }}>
                <p className="text-[12px] leading-snug text-slate-800">{m.text}</p>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] text-slate-400">{m.subject.toUpperCase()}</span>
                  <KindTag kind={m.kind} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div {...fx(on, 1600, 'mt-4 flex items-center gap-3 text-xs text-slate-600')}>
        <span className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <span className="tour-bar h-full bg-rose-400" style={{ ['--w' as string]: '50%' }} />
          <span className="tour-bar h-full bg-amber-300" style={{ ['--w' as string]: '50%' }} />
        </span>
        <span className="whitespace-nowrap">3 real gaps · 3 slips</span>
      </div>
    </div>
  );
}

/* ── 4. Quirks ──────────────────────────────────────────────────────────── */

type Status = 'MET' | 'MISSED' | 'NOT_TESTED';
/** Check names are the real ones from quirks.json; the results are a sample. */
const QUIRK_ROWS: { p: PillarCategory; checks: [string, Status][] }[] = [
  { p: 'CON', checks: [['Used the right rule', 'MET'], ['Kept both sides balanced', 'MET'], ['Explained why it works', 'MET'], ['Spotted a restriction', 'NOT_TESTED']] },
  { p: 'STR', checks: [['Clear setup', 'MET'], ['Smart method', 'MET'], ['Drew a diagram', 'NOT_TESTED'], ['Found every case', 'MISSED']] },
  { p: 'PRC', checks: [['Showed every step', 'MET'], ['Kept every sign', 'MISSED'], ['Factored cleanly', 'MISSED'], ['Fully simplified', 'MISSED']] },
  { p: 'FAC', checks: [['Accurate arithmetic', 'MET'], ['Handled negatives', 'MET'], ['Rounded correctly', 'NOT_TESTED'], ['Remembered the formula', 'MET']] },
  { p: 'COM', checks: [['Included units', 'MISSED'], ['Wrote a final sentence', 'MET'], ['Neat, easy-to-follow work', 'MET'], ['Wrote the maths correctly', 'MISSED']] },
  { p: 'TST', checks: [['Checked the answer', 'MISSED'], ['Answered every part', 'MET'], ['Kept going', 'MET'], ['Caught your own mistake', 'MET']] },
];

/** Same rule as lib/quirks: of the checks that apply, 2/3+ met is a quirk, 1/4 or fewer an antiquirk. */
function rowStatus(checks: [string, Status][]): 'QUIRK' | 'ANTIQUIRK' | 'NEUTRAL' {
  const applied = checks.filter(([, s]) => s !== 'NOT_TESTED');
  const met = applied.filter(([, s]) => s === 'MET').length;
  if (!applied.length) return 'NEUTRAL';
  const r = met / applied.length;
  if (r >= 2 / 3) return 'QUIRK';
  if (r <= 1 / 4) return 'ANTIQUIRK';
  return 'NEUTRAL';
}

const CHECK_STYLE: Record<Status, { icon: typeof Check; cls: string }> = {
  MET: { icon: Check, cls: 'bg-emerald-100 text-emerald-700' },
  MISSED: { icon: X, cls: 'bg-rose-100 text-rose-700' },
  NOT_TESTED: { icon: Minus, cls: 'bg-slate-100 text-slate-400' },
};

function QuirksScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={Sparkles} label="Quirks and antiquirks" tag="24 CHECKS" />
      <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 lg:mt-6">
        {QUIRK_ROWS.map(({ p, checks }, r) => {
          const status = rowStatus(checks);
          return (
            <div key={p} className="flex items-center gap-3 px-3 py-2.5">
              <span className="w-24 shrink-0 truncate text-xs font-semibold text-slate-800 sm:w-28 sm:text-sm">{PILLARS[p].short}</span>
              <span className="flex flex-1 gap-1.5">
                {checks.map(([name, s], c) => {
                  const { icon: Icon, cls } = CHECK_STYLE[s];
                  return (
                    <span key={name} title={name} {...fx(on, 200 + r * 110 + c * 70, `tour-pop grid h-6 w-6 place-items-center rounded-md ${cls}`)}>
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  );
                })}
              </span>
              <span
                {...fx(
                  on,
                  600 + r * 110,
                  `rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                    status === 'QUIRK'
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      : status === 'ANTIQUIRK'
                        ? 'bg-rose-50 text-rose-700 ring-rose-200'
                        : 'bg-slate-50 text-slate-500 ring-slate-200'
                  }`,
                )}
              >
                {status === 'QUIRK' ? 'Quirk' : status === 'ANTIQUIRK' ? 'Antiquirk' : 'Neutral'}
              </span>
            </div>
          );
        })}
      </div>
      <div {...fx(on, 1500, 'mt-auto pt-4')}>
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
            <Sparkles className="h-4 w-4" aria-hidden />
          </span>
          <p className="text-sm text-emerald-900">
            <span className="font-semibold">New!</span> Test habits quirk earned for the first time.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── 5. The 3-stage worksheet ──────────────────────────────────────────── */

function WorksheetScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={Layers} label="Your practice worksheet · Finding the vertex" tag="SAMPLE" />
      <div className="mt-4 flex flex-1 flex-col justify-center gap-2.5">
        {/* Stage A: Diagnostic Mirror */}
        <div {...fx(on, 100, 'rounded-xl border border-slate-200 p-3')}>
          <StageLabel n={1} title="See what went wrong" sub="Your line next to the right one" />
          <div className="mt-2 grid grid-cols-2 gap-2 text-[13px]">
            <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 ring-1 ring-rose-200">
              <p className="font-mono text-[10px] text-rose-700">WHAT YOU WROTE</p>
              <MathText text="t = \frac{20}{-10} = -2" mode="math" />
            </div>
            <div {...fx(on, 500, 'rounded-lg bg-emerald-50 px-2.5 py-1.5 ring-1 ring-emerald-200')}>
              <p className="font-mono text-[10px] text-emerald-700">THE RIGHT WAY</p>
              <MathText text="t = -\frac{20}{2(-5)} = 2" mode="math" />
            </div>
          </div>
        </div>
        {/* Stage B: Faded Scaffolding, blanks fill in */}
        <div {...fx(on, 350, 'rounded-xl border border-slate-200 p-3')}>
          <StageLabel n={2} title="Fix it with help" sub="Fill in the blanks, checked as you go" />
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-slate-700">
            For h = −5t² + 30t, t = −b ÷ 2a =
            <Blank on={on} delay={900} value="−30" /> ÷ <Blank on={on} delay={1150} value="−10" /> =
            <Blank on={on} delay={1400} value="3" />
          </p>
        </div>
        {/* Stage C: Independent Transfer */}
        <div {...fx(on, 600, 'rounded-xl border border-slate-200 p-3')}>
          <StageLabel n={3} title="Try one on your own" sub="A new problem, with a checklist" />
          <p className="mt-2 text-[13px] text-slate-700">Now you: a rocket follows h = −4.9t² + 49t. Find its peak.</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
            {['Used −b ÷ 2a', 'Height is positive', 'Units in metres'].map((c, i) => (
              <li key={c} className="flex items-center gap-1">
                <span {...fx(on, 1600 + i * 150, 'tour-pop grid h-3.5 w-3.5 place-items-center rounded-sm bg-emerald-500 text-white')}>
                  <Check className="h-2.5 w-2.5" aria-hidden />
                </span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div {...fx(on, 1800, 'mt-3 flex flex-wrap items-center gap-2 text-xs')}>
        <span className="boson-badge boson-badge--accent">Then: extra practice, easy to hard</span>
        <span className="boson-badge">Print it as a PDF</span>
      </div>
    </div>
  );
}

function StageLabel({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className="grid h-5 w-5 place-items-center rounded-md bg-indigo-600 font-mono text-[11px] text-white">{n}</span>
        {title}
      </span>
      <span className="text-xs text-slate-500">{sub}</span>
    </p>
  );
}

function Blank({ on, delay, value }: { on: boolean; delay: number; value: string }) {
  return (
    <span className="inline-grid min-w-[2.6rem] place-items-center rounded-md border border-dashed border-indigo-300 bg-indigo-50/50 px-1.5 py-0.5">
      <span {...fx(on, delay, 'font-semibold text-indigo-800 [grid-area:1/1]')}>{value}</span>
    </span>
  );
}

/* ── 6. Textbook assist ─────────────────────────────────────────────────── */

const TEXTBOOK_HINTS = [
  'Both equations have a y, with opposite signs.',
  'Add the two equations to get rid of y.',
  'You get 2x = 14. Solve for x, then put it back in to find y.',
];

function TextbookScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={BookOpen} label="Textbook · Chapter 4, Linear systems" tag="MAX" />
      <div className="mt-4 grid flex-1 gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        {/* The textbook page, with the problem picked out */}
        <div {...fx(on, 0, 'tour-paper relative self-start overflow-hidden rounded-lg border border-slate-200 bg-[#fbfaf6] p-3.5 shadow-sm')}>
          <p className="font-mono text-[10px] text-slate-400">P. 212 · EXERCISES</p>
          <div className="mt-2 space-y-2 font-serif text-[13px] text-slate-500">
            <p>3. Solve 3x + y = 7 and x − y = 1.</p>
            <p className="relative">
              <span className="relative z-10 text-slate-900">4. Solve the system x + y = 10 and x − y = 4.</span>
              <span {...fx(on, 450, 'tour-mask absolute -inset-x-1 -inset-y-0.5 rounded bg-amber-200/70')} />
            </p>
            <p>5. Solve 2x + 3y = 12 and x − y = 1.</p>
            <p className="hidden sm:block">6. A store sells 40 tickets…</p>
          </div>
        </div>
        {/* Hints, one at a time */}
        <div className="flex flex-col gap-2">
          <p {...fx(on, 300, 'text-sm font-semibold text-slate-900')}>Problem 4</p>
          {TEXTBOOK_HINTS.map((h, i) => (
            <div key={h} {...fx(on, 700 + i * 450, 'rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-950 ring-1 ring-amber-200')}>
              <span className="font-semibold">Hint {i + 1}</span> · {h}
            </div>
          ))}
          <div {...fx(on, 2100, 'mt-auto rounded-lg bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900 ring-1 ring-emerald-200')}>
            <span className="font-semibold">Check:</span> put your x and y into both equations.
          </div>
        </div>
      </div>
      <p {...fx(on, 2200, 'mt-3 text-xs text-slate-500')}>No answer key handed over. Each hint opens only when you ask for the next one.</p>
    </div>
  );
}

/* ── 7. Student portal ──────────────────────────────────────────────────── */

const PORTAL_MODES = [
  { icon: Camera, title: 'Grade Worksheet Photo', blurb: 'Snap handwritten work, see why each step went right or wrong.', plan: 'Free' },
  { icon: Presentation, title: 'Generate from Slides', blurb: 'Turn slides or a PDF booklet into practice problems.', plan: 'Premium' },
  { icon: BookOpen, title: 'Assist Textbook', blurb: 'Send textbook pages and get step-by-step hints.', plan: 'Max' },
];

function PortalScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <div {...fx(on, 0)}>
        <p className="eyebrow">Student portal</p>
        <p className="mt-1 font-display text-xl font-bold tracking-display text-slate-900 sm:text-2xl">Hi Jordan, what are we working on?</p>
      </div>
      <div {...fx(on, 150, 'mt-3 flex items-center gap-3 text-xs text-slate-500')}>
        <span className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <span className={`tour-grow-x h-full bg-indigo-500 ${on ? 'is-on' : ''}`} style={{ width: '70%', ['--d' as string]: '400ms' }} />
        </span>
        7 of 10 uploads left
      </div>
      <div {...fx(on, 300, 'mt-4 flex items-center gap-3 rounded-xl bg-indigo-600 px-4 py-3.5 text-white shadow-[0_10px_30px_-12px_rgba(79,70,229,0.7)]')}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15">
          <Layers className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Today’s worksheet</span>
          <span className="block truncate text-xs text-indigo-100">Finding the vertex · ready</span>
        </span>
        <ChevronRight className="h-5 w-5" aria-hidden />
      </div>
      <div {...fx(on, 450, 'mt-2 flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-2.5')}>
        <History className="h-4 w-4 text-indigo-600" aria-hidden />
        <span className="flex-1 text-sm font-semibold text-slate-800">Upload history</span>
        <span className="text-xs text-slate-500">12 uploads</span>
      </div>
      <div className="mt-3 grid flex-1 content-start gap-2 sm:grid-cols-3">
        {PORTAL_MODES.map(({ icon: Icon, title, blurb, plan }, i) => (
          <div key={title} {...fx(on, 650 + i * 160, 'tour-drop rounded-xl border border-slate-200 bg-white p-3 shadow-sm')}>
            <div className="flex items-center justify-between">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className={`boson-badge ${plan === 'Free' ? 'boson-badge--ok' : 'boson-badge--accent'}`}>{plan}</span>
            </div>
            <p className="mt-2 text-[13px] font-semibold leading-snug text-slate-900">{title}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500">{blurb}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── 8. Parents and teachers ────────────────────────────────────────────── */

const FORECAST = [
  { label: 'Level 1', h: 8 },
  { label: 'Level 2', h: 22 },
  { label: 'Level 3', h: 52 },
  { label: 'Level 4', h: 18 },
];
const CLASS_ROWS = ['Student A', 'Student B', 'Student C', 'Student D', 'Student E'];
/** 0 = strong, 3 = struggling. Sample class. */
const HEAT = [
  [0, 1, 2, 0, 1, 1],
  [1, 0, 3, 1, 2, 1],
  [0, 1, 2, 0, 1, 3],
  [2, 1, 3, 1, 0, 2],
  [0, 0, 2, 1, 1, 1],
];
const HEAT_CLS = ['bg-emerald-200', 'bg-emerald-100', 'bg-amber-200', 'bg-rose-300'];

function ProgressScene({ on }: { on: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <SceneHead icon={Sparkles} label="Parent and teacher views" tag="SAMPLE" />
      <div className="mt-5 grid flex-1 gap-3 sm:grid-cols-2">
        <div {...fx(on, 0, 'flex flex-col rounded-xl border border-slate-200 p-4')}>
          <p className="text-xs font-semibold text-slate-800">Achievement forecast · EQAO</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Likely result, from diagnostic history</p>
          <div className="mt-4 flex flex-1 items-end gap-2" style={{ minHeight: 110 }}>
            {FORECAST.map((b, i) => (
              <div key={b.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span
                  className={`tour-grow w-full rounded-t-md ${i === 2 ? 'bg-indigo-600' : 'bg-indigo-200'} ${on ? 'is-on' : ''}`}
                  style={{ height: `${b.h * 1.6}%`, ['--d' as string]: `${200 + i * 120}ms` }}
                />
                <span className="font-mono text-[10px] text-slate-500">{b.label.replace('Level ', 'L')}</span>
              </div>
            ))}
          </div>
          <p {...fx(on, 800, 'mt-3 text-sm text-slate-700')}>
            <span className="font-display text-xl font-extrabold text-slate-900">Level 3</span> · 52% likely
          </p>
        </div>
        <div {...fx(on, 200, 'flex flex-col rounded-xl border border-slate-200 p-4')}>
          <p className="text-xs font-semibold text-slate-800">Class patterns · six pillars</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Where the class is slipping</p>
          <div className="mt-3 grid grid-cols-[auto_repeat(6,minmax(0,1fr))] items-center gap-1">
            <span />
            {PILLAR_ORDER.map((p) => (
              <span key={p} className="text-center font-mono text-[9px] text-slate-400">
                {p}
              </span>
            ))}
            {CLASS_ROWS.map((name, r) => (
              <Row key={name} name={name} r={r} on={on} />
            ))}
          </div>
          <p {...fx(on, 1300, 'mt-3 text-sm text-slate-700')}>
            <span className="font-semibold text-slate-900">Procedure</span> is the class-wide gap this week.
          </p>
        </div>
      </div>
      <div {...fx(on, 1500, 'mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200')}>
        <span className="font-mono font-semibold tracking-[0.2em] text-slate-900">QK7F·2M9D</span>
        Parent link code from the student’s account
      </div>
    </div>
  );
}

function Row({ name, r, on }: { name: string; r: number; on: boolean }) {
  return (
    <>
      <span className="pr-1 text-[10px] text-slate-500">{name.replace('Student ', '')}</span>
      {HEAT[r].map((v, c) => (
        <span key={c} {...fx(on, 350 + (r + c) * 55, `tour-pop h-5 rounded-[4px] ${HEAT_CLS[v]} ${c === 2 ? 'ring-1 ring-rose-400/60' : ''}`)} />
      ))}
    </>
  );
}
