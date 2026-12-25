'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { HOME_SUBJECTS as SUBJECTS, LEVELS, type HomeSubject, type LevelId } from '@/lib/homeSubjects';
import FindTheStep from './FindTheStep';
import { Arrow, Hand, Ring } from './Hand';
import HintLadder from './HintLadder';
import HeroBinder from './HeroBinder';
import { Section } from './Page';
import WorksheetTry from './WorksheetTry';

/** For each subject: how many named mistakes it has, and one of each kind. Built on the server from the grader's lists. */
export type Kinds = Record<string, { count: number; rows: { name: string; ask: string; example: string; tag?: 'Slip' | 'Real gap' }[] }>;

const BEAT_MS = 900;
const SEEN = 'qs-intro-seen';
/** How long the old examples take to fade before the new ones replace them. Same as .qs-inside in site.css. */
const FADE_MS = 140;

/**
 * The binders at the top of the home page, and everything that changes with them. On a first visit
 * the page flips through every binder, comes back to math, and only then shows the headline. Any key,
 * tap or scroll skips to the end; repeat visits and reduced motion start there.
 */
export default function HomeBinder({ kinds }: { kinds: Kinds }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'done'>('intro');
  const [level, setLevel] = useState<LevelId>('g9');
  const [dir, setDir] = useState<'left' | 'right'>('left');
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (phase === 'done') {
      try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
      return;
    }
    let seen = window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.scrollY > 40;
    try { seen ||= sessionStorage.getItem(SEEN) === '1'; } catch { /* private mode */ }
    if (seen) { setPhase('done'); return; }
    let n = 0;
    const finish = () => { window.clearInterval(timer); setIndex(0); setPhase('done'); };
    // Pressing a binder stops the flipping and leaves the rest to its click; finishing here would move it out from under the pointer.
    const skip = (e: Event) => {
      if (e.type === 'pointerdown' && e.target instanceof Element && e.target.closest('.qs-binders, .qs-levels')) window.clearInterval(timer);
      else finish();
    };
    const timer = window.setInterval(() => {
      n += 1;
      if (n >= SUBJECTS.length) finish();
      else setIndex(n);
    }, BEAT_MS);
    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    events.forEach((e) => window.addEventListener(e, skip, { passive: true }));
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, skip));
    };
  }, [phase]);

  // The rest of the page waits for the intro to end, so it doesn't flicker underneath.
  const target = phase === 'done' ? index : 0;
  const subject = SUBJECTS[target];
  const levelIndex = LEVELS.findIndex((l) => l.id === level);
  // What the rest of the page shows. It runs a moment behind the choice, so the old text can fade out first.
  const [shown, setShown] = useState({ target, level });
  const leaving = shown.target !== target || shown.level !== level;
  useEffect(() => {
    if (!leaving) return;
    const wait = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FADE_MS;
    const timer = window.setTimeout(() => setShown({ target, level }), wait);
    return () => window.clearTimeout(timer);
  }, [leaving, target, level]);
  const levelName = LEVELS[levelIndex].name;

  return (
    <>
      <section className="qs-hero" data-phase={phase} data-paper={SUBJECTS[index].id} aria-labelledby="hero-title">
        <noscript><style>{'.qs-reveal{opacity:1!important;clip-path:none!important;transform:none!important}'}</style></noscript>
        <div className="qs-wrap qs-binders-head">
          <p id="binders-label" className="qs-binders-title">One binder for every subject.</p>
          <p id="binders-help" className="font-semibold">Click one to see what goes in it.</p>
        </div>
        <div className="qs-wrap qs-binders" role="group" aria-labelledby="binders-label" aria-describedby="binders-help">
          {SUBJECTS.map((s, i) => (
            <button key={s.id} type="button" data-paper={s.id} aria-pressed={i === index} onClick={() => { setPhase('done'); setIndex(i); setPicked(true); }}>
              <HeroBinder name={s.name} looksFor={s.looksFor} />
            </button>
          ))}
        </div>
        <p role="status" className="sr-only">{picked ? `Showing ${subject.name}, grades ${levelName}. The examples on this page have changed.` : ''}</p>
        <div className="qs-hero__pad qs-pad">
          <div className="qs-wrap flex flex-1 flex-col">
            <div className="qs-levels" role="group" aria-labelledby="levels-label">
              <span id="levels-label" className="font-semibold">Grade level</span>
              <div style={{ '--from': `${levelIndex * 25}%`, '--to': `${(LEVELS.length - 1 - levelIndex) * 25}%` } as CSSProperties}>
                {LEVELS.map((l) => (
                  <button key={l.id} type="button" aria-pressed={l.id === level} onClick={() => { if (phase === 'intro') { setIndex(0); setPhase('done'); } setDir(LEVELS.indexOf(l) > levelIndex ? 'right' : 'left'); setLevel(l.id); setPicked(true); }}>{l.name}</button>
                ))}
                {/* The dark half: the same labels in white, uncovered only where the highlight is. */}
                <div className="qs-levels__on" data-dir={dir} aria-hidden>{LEVELS.map((l) => <span key={l.id}>{l.name}</span>)}</div>
              </div>
            </div>
            <div className="qs-sheets">
              {/* Every sheet stays in place, so one can fade into the next and the headline below never moves. */}
              {SUBJECTS.flatMap(({ id, levels }, i) => LEVELS.map((l) => ({ key: id + l.id, hero: levels[l.id].hero, on: i === index && l.id === level }))).map(({ key, hero, on }) => (
                <div key={key} aria-hidden={!on}>
                  <p className="font-semibold"><Hand>{hero.question}</Hand> <span className="font-normal">Sample work.</span></p>
                  <ol className="qs-working qs-hand">
                    {hero.lines.map((line, n) => (
                      <li key={line} className={n === hero.wrong ? 'is-wrong' : undefined}>
                        {n === hero.wrong ? (
                          <>
                            <Ring draw={on}><Hand>{line}</Hand></Ring>
                            <Arrow />
                            <span className="qs-note"><span className="sr-only">Mistake: </span>{hero.note[0]}<br />{hero.note[1]}</span>
                          </>
                        ) : <span><Hand>{line}</Hand></span>}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <div className="qs-hero__foot">
              <h1 id="hero-title" className="qs-h1 qs-reveal">Binders that grow with you.</h1>
              <div className="flex flex-col-reverse items-start gap-4 lg:flex-col lg:gap-5">
                <p className="qs-reveal qs-clear">Keep every page you do, from kindergarten to Grade 12. When one went wrong, Quark finds the line that broke and what keeps coming up.</p>
                <Link href="/demo" className="qs-btn w-full sm:w-auto">Open the sample binders</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="qs-inside" data-leaving={leaving}>
        <Inside s={SUBJECTS[shown.target]} level={shown.level} paper={subject.id} kinds={kinds[SUBJECTS[shown.target].id]} />
      </div>
    </>
  );
}

/** What's inside the chosen binder. The exercises are keyed by subject and grade level, so each starts fresh. `paper` changes at once; the words follow. */
function Inside({ s, level, paper, kinds }: { s: HomeSubject; level: LevelId; paper: string; kinds: Kinds[string] }) {
  const id = s.id + level;
  const levelName = LEVELS.find((l) => l.id === level)!.name;
  const sample = s.levels[level];
  const lower = s.name === 'English' ? s.name : s.name.toLowerCase();
  const lostTo = sample.tests.map(([, , kind]) => kind);
  const count = (kind: string) => lostTo.filter((k) => k === kind).length;
  const main = lostTo.reduce((a, b) => (count(b) > count(a) ? b : a));

  return (
    <>
      <section className="qs-section border-t-2 border-[color:var(--ink)]" data-paper={paper} aria-labelledby="inside-heading">
        <div className="qs-wrap qs-split">
          <h2 id="inside-heading" className="qs-h2">Inside the {lower} binder</h2>
          <div>
            <dl className="qs-rows">
              <InfoRow term="Keeps">Notes, worksheets, tests and handouts. Save as many as you like, as photos, PDF, Word or PowerPoint.</InfoRow>
              <InfoRow term="Checks for">{s.looksFor[0].toUpperCase() + s.looksFor.slice(1)}.</InfoRow>
              <InfoRow term="This sample">Grades {levelName}, {sample.sheet.topic}.</InfoRow>
              <InfoRow term="Covers">{s.covers}.</InfoRow>
              <InfoRow term="Mistakes">{kinds.count} named mistakes, sorted into six kinds.</InfoRow>
              <InfoRow term="Grows">From kindergarten to Grade 12. Last year’s pages stay when you move up a grade.</InfoRow>
            </dl>
            <p className="mt-6"><Link href="/subjects" className="qs-link py-2">See every subject and curriculum</Link></p>
          </div>
        </div>
      </section>

      <section className="qs-section" aria-labelledby="kind-heading">
        <div className="qs-wrap">
          <h2 id="kind-heading" className="qs-h2 max-w-[14em]">Two wrong answers can need very different help.</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-20">
            <WrongAnswer title="A slip" example={sample.slip} big={s.id === 'math'}>You know how to do this and lost it for a second. A quick check is enough.</WrongAnswer>
            <WrongAnswer title="A real gap" example={sample.gap} big={s.id === 'math'}>The idea behind it needs another look. More of the same homework won’t fix it.</WrongAnswer>
          </div>
          <p className="qs-lede mt-12">Quark tells you which one it was, so a careless mistake never looks like you don’t get it.</p>
        </div>
      </section>

      <section className="qs-section qs-pad" data-paper={paper} aria-labelledby="find-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <h2 id="find-heading" className="qs-h1">Can you find it first?</h2>
          <FindTheStep key={id} {...sample.find} />
        </div>
      </section>

      <Section id="kinds-heading" title="Every mistake is one of six kinds." sub={`Each kind gets fixed a different way. The same six work for every subject. These are from ${lower}.`} split>
        <dl className="qs-rows">
          {kinds.rows.map(({ name, ask, example, tag }) => (
            <div key={name} className="grid gap-x-8 gap-y-1 sm:grid-cols-[13rem_1fr]">
              <dt className="qs-h3 font-extrabold">{name}</dt>
              <dd>
                <span className="font-semibold">{ask}</span><br />
                {example} {tag && <span className={`font-semibold ${tag === 'Slip' ? 'qs-slip' : 'qs-mark'}`}>{tag}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <section className="qs-section" data-paper={paper} aria-labelledby="sheet-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="sheet-heading" className="qs-h2">{s.id === 'math' ? 'Then it writes a worksheet from your mistake.' : 'Practice from your own mistake. Math first.'}</h2>
            <p className="qs-lede mt-6">{s.id === 'math' ? 'Every upload with a mistake gets its own worksheet, made overnight. It starts from your own line of working. This one comes from the problem at the top of the page.' : `This is what one looks like for ${lower}. For now Quark makes them for math only; ${lower} pages get the full check.`}</p>
            {s.id === 'math' && <p className="qs-body mt-4">Extra practice runs from easy to hard, online or as a PDF.</p>}
            <p className="mt-6"><Link href="/families" className="qs-link py-1">What students and parents get</Link></p>
          </div>
          <WorksheetTry key={id} {...sample.sheet} wrote={sample.hero.lines[sample.hero.wrong]} />
        </div>
      </section>

      <Section id="hints-heading" title="Stuck on homework? Hints, not answers." sub="Send up to 10 textbook pages. Quark finds each problem and gives one hint at a time, so you try every step before seeing the next. Textbook help comes with Max." split>
        <HintLadder key={id} {...sample.hints} />
      </Section>

      <section className="qs-section" data-paper={paper} aria-labelledby="pattern-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="pattern-heading" className="qs-h2">One test is a mark. A full binder shows the pattern.</h2>
            <p className="qs-lede mt-6">Each binder counts the mistakes on your checked pages, shows which ones keep coming up, and links back to every page they’re on. Parents can link with a code and follow along.</p>
            <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
              <Link href="/families" className="qs-link py-1">For students and parents</Link>
              <Link href="/schools" className="qs-link py-1">For teachers and schools</Link>
            </p>
          </div>
          <div className="qs-sheet">
            <table className="qs-grades w-full text-left">
              <caption className="qs-h3 pb-4 text-left font-extrabold">Sample: Alex’s last five {lower} grades</caption>
              <thead>
                <tr className="border-b-2 border-[color:var(--ink)] align-bottom">
                  <th scope="col" className="font-semibold">Test</th>
                  <th scope="col" className="font-semibold">Marks lost to</th>
                  <th scope="col" className="font-semibold">Grade</th>
                </tr>
              </thead>
              <tbody>
                {sample.tests.map(([name, grade, kind]) => (
                  <tr key={name} className="border-b border-[color:var(--edge)]">
                    <th scope="row" className="font-semibold leading-snug">{name}</th>
                    <td className={kind === main ? 'font-extrabold' : ''}>{kind}</td>
                    <td className="text-2xl font-extrabold tabular-nums">{grade}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="qs-hand mt-5 text-2xl">{main} on {count(main)} of 5 tests. Start there.</p>
          </div>
        </div>
      </section>
    </>
  );
}

function InfoRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-[9rem_1fr]">
      <dt className="font-extrabold">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function WrongAnswer({ title, example: [start, ringed, why], big, children }: { title: string; example: [string, string, string]; big?: boolean; children: ReactNode }) {
  return (
    <div>
      <p className={`qs-hand ${big ? 'qs-hand-xl' : 'qs-hand-mid'}`}><Hand>{start}</Hand> <Ring><Hand>{ringed}</Hand></Ring></p>
      <h3 className="qs-h3 mt-4">{title}</h3>
      <p className="qs-body mt-2"><strong>{why}</strong> {children}</p>
    </div>
  );
}
