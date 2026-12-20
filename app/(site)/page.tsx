import Link from 'next/link';
import AccountCard from '@/components/AccountCard';
import PadHero from '@/components/site/PadHero';
import FindTheStep from '@/components/site/FindTheStep';
import HintLadder from '@/components/site/HintLadder';
import WorksheetTry from '@/components/site/WorksheetTry';
import { Ring } from '@/components/site/Hand';
import { Section } from '@/components/site/Page';
import { IS_LIVE } from '@/lib/api';
import { homeJsonLd } from '@/lib/seo';

const FAQ: [q: string, a: string][] = [
  [
    'Which courses does Quark cover?',
    'Quark grades math from kindergarten to Grade 12. You pick your curriculum and grade, including Ontario, British Columbia, Alberta, Quebec and other provinces, US Common Core and state standards, the National Curriculum in England and GCSE, IB and AP, and Quark pitches the diagnosis to that level. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest. Chemistry, physics, biology, English and history are next. Their mistake lists are drafted on the same six pillars, but Quark does not grade them yet.',
  ],
  ['Do I need an account to try it?', 'No. The How it works page has the student and parent screens built in with a sample quiz, so you can click through everything first. Nothing is saved.'],
  ['Does it give the answers?', 'It shows where the working went off track and what kind of mistake it was, then builds practice to fix it. The goal is understanding, not a finished answer key.'],
  [
    'What does it cost?',
    'Free includes 10 uploads a month, step-by-step diagnosis and practice worksheets. Premium ($15/month) adds unlimited uploads, deeper diagnosis, mood-aware practice and mastery forecasts. Max ($29/month) adds textbook help, Google Classroom sync and class reports. See the plans page for details.',
  ],
];

const KINDS: [name: string, ask: string, example: string, kind: 'Slip' | 'Real gap'][] = [
  ['Concepts', 'Do you get the idea?', 'Thinking a bigger denominator means a bigger fraction.', 'Real gap'],
  ['Strategy', 'Did you pick the right way in?', 'Adding when the question needed a ratio.', 'Real gap'],
  ['Procedure', 'Did you follow the steps?', 'Dropping a minus sign halfway through.', 'Slip'],
  ['Calculation', 'Is the arithmetic right?', 'Writing 7 × 8 = 54.', 'Slip'],
  ['Communication', 'Did you answer what was asked?', 'A correct number with no units.', 'Slip'],
  ['Test habits', 'Did you check it makes sense?', 'A ball that ends up below the ground.', 'Real gap'],
];

const TALLY: [string, number][] = [['Concepts', 1], ['Strategy', 0], ['Procedure', 5], ['Calculation', 3], ['Communication', 1], ['Test habits', 0]];

/** Keep the statuses in step with the Subjects page and gradable_subjects in curricula.json. */
const PAPERS: [id: string, name: string, status: string][] = [
  ['math', 'Math', 'Graded today, kindergarten to Grade 12, in your own curriculum.'],
  ['chemistry', 'Chemistry', 'Grading next'],
  ['physics', 'Physics', 'Grading next'],
  ['biology', 'Biology', 'Grading next'],
  ['history', 'History', 'Planned'],
  ['english', 'English', 'Planned'],
];

export default function HomePage() {
  return (
    <>
      {/* schema.org data (organization, app, plans, these questions) for search engines. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(FAQ)).replace(/</g, '\\u003c') }} />
      <PadHero />

      <section className="qs-section" aria-labelledby="kind-heading">
        <div className="qs-wrap">
          <h2 id="kind-heading" className="qs-h2 max-w-[14em]">Two wrong answers can need very different help.</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-20">
            <div>
              <p className="qs-hand qs-hand-xl">7 × 8 = <Ring>54</Ring></p>
              <h3 className="qs-h3 mt-4">A slip</h3>
              <p className="qs-body mt-2">You know how to do this and lost it for a second. A quick check is enough.</p>
            </div>
            <div>
              <p className="qs-hand qs-hand-xl">1/2 + 1/3 = <Ring>2/5</Ring></p>
              <h3 className="qs-h3 mt-4">A real gap</h3>
              <p className="qs-body mt-2">The idea behind it needs another look. More of the same homework won’t fix it.</p>
            </div>
          </div>
          <p className="qs-lede mt-12">Quark tells you which one it was, so a careless mistake never looks like you don’t get it.</p>
        </div>
      </section>

      <section className="qs-section qs-pad" data-paper="math" aria-labelledby="find-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <h2 id="find-heading" className="qs-h1">Can you find it first?</h2>
          <FindTheStep />
        </div>
      </section>

      <Section id="kinds-heading" title="Every mistake is one of six kinds." sub="Each kind gets fixed a different way. The same six work for every subject." split>
        <dl className="qs-rows">
          {KINDS.map(([name, ask, example, kind]) => (
            <div key={name} className="grid gap-x-8 gap-y-1 sm:grid-cols-[13rem_1fr]">
              <dt className="qs-h3 font-extrabold">{name}</dt>
              <dd>
                <span className="font-semibold">{ask}</span><br />
                {example} <span className={`font-semibold ${kind === 'Slip' ? 'qs-slip' : 'qs-mark'}`}>{kind}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <section className="qs-section" data-paper="physics" aria-labelledby="sheet-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="sheet-heading" className="qs-h2">Then it writes a worksheet from your mistake.</h2>
            <p className="qs-lede mt-6">Every upload with a mistake gets its own worksheet, made overnight. It starts from your own line of working. This one comes from the problem at the top of the page.</p>
            <p className="qs-body mt-4">Extra practice runs from easy to hard, online or as a PDF.</p>
            <p className="mt-6"><Link href="/families" className="qs-link py-1">What students and parents get</Link></p>
          </div>
          <WorksheetTry />
        </div>
      </section>

      <Section id="hints-heading" title="Stuck on homework? Hints, not answers." sub="Send up to 10 textbook pages. Quark finds each problem and gives one hint at a time, so you try every step before seeing the next. Textbook help comes with Max." split>
        <HintLadder />
      </Section>

      <section className="qs-section" data-paper="biology" aria-labelledby="pattern-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="pattern-heading" className="qs-h2">One test is a mark. Five tests are a pattern.</h2>
            <p className="qs-lede mt-6">Parents link to a child with a code and see where the mistakes keep coming from. Teachers see the same for a whole class.</p>
            <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
              <Link href="/families" className="qs-link py-1">For students and parents</Link>
              <Link href="/schools" className="qs-link py-1">For teachers and schools</Link>
            </p>
          </div>
          <div className="qs-sheet">
            <p className="qs-h3 font-extrabold">Sample: Alex’s last five tests</p>
            <dl className="mt-4">
              {TALLY.map(([name, n]) => (
                <div key={name} className="flex flex-wrap items-center justify-between gap-x-6 border-b border-[color:var(--edge)] py-2.5">
                  <dt className={n === 5 ? 'font-extrabold' : ''}>{name}</dt>
                  <dd className="flex items-center gap-4"><Tally n={n} /><span className="w-4 text-right font-bold">{n}</span></dd>
                </div>
              ))}
            </dl>
            <p className="qs-hand mt-5 text-2xl">Half are procedure. Start there.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="papers-heading">
        <div className="qs-wrap pb-10 pt-[clamp(4rem,9vw,8rem)]">
          <h2 id="papers-heading" className="qs-h2 max-w-[14em]">Math today. The rest of your binder next.</h2>
        </div>
        <ul className="qs-papers">
          {PAPERS.map(([id, name, status]) => (
            <li key={id} data-paper={id}>
              <h3 className={id === 'math' ? 'qs-h1' : 'qs-h3'}>{name}</h3>
              <p className={id === 'math' ? 'qs-lede mt-3' : 'mt-1'}>{status}</p>
            </li>
          ))}
        </ul>
        <div className="qs-wrap py-8"><Link href="/subjects" className="qs-link py-2">See every subject and curriculum</Link></div>
      </section>

      <Section id="privacy-heading" title="Names are blurred before the page is read." split>
        <ul className="qs-rows text-xl">
          <li>Location and camera details are removed from every photo.</li>
          <li>Photos, results and analysis stay in Canada.</li>
          <li>Photos are deleted after 90 days.</li>
          <li>No ads, and we don’t sell personal information.</li>
        </ul>
        <p className="mt-6"><Link href="/privacy" className="qs-link py-2">Read what happens to a photo</Link></p>
      </Section>

      <section className="qs-section" data-paper="history" aria-labelledby="faq-heading">
        <div className="qs-wrap qs-split">
          <h2 id="faq-heading" className="qs-h2">Questions</h2>
          <div>
            <div className="qs-rows">
              {FAQ.map(([q, a]) => (
                <details key={q} className="qs-fold"><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
            <p className="mt-6"><Link href="/faq" className="qs-link py-2">All questions</Link></p>
          </div>
        </div>
      </section>

      <section id="get-started" className="qs-section qs-pad border-t-2 border-[color:var(--ink)]" data-paper="math" aria-labelledby="start-heading">
        <div className={`qs-wrap ${IS_LIVE ? 'qs-split qs-split--even' : ''}`}>
          <div>
            <h2 id="start-heading" className={`qs-h1 ${IS_LIVE ? 'lg:!text-[4.5rem]' : ''}`}>Got a marked test in your bag?</h2>
            <p className="qs-lede mt-6">Click through the student and parent screens with a sample quiz first. No account needed, and nothing is saved.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link href="/how-it-works" className="qs-btn">Try the sample</Link>
              <Link href="/plans" className="qs-link py-2">Compare plans</Link>
            </div>
          </div>
          {IS_LIVE && <div className="qs-forms qs-sheet"><AccountCard /></div>}
        </div>
      </section>
    </>
  );
}

/** Pencil tally marks: four strokes and a slash. */
function Tally({ n }: { n: number }) {
  return (
    <svg width={Math.max(n, 1) * 11 + 8} height="28" viewBox={`0 0 ${Math.max(n, 1) * 11 + 8} 28`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
      {Array.from({ length: Math.min(n, 4) }, (_, i) => <path key={i} d={`M${8 + i * 11} 4L${6 + i * 11} 24`} />)}
      {n === 5 && <path d="M2 20L46 7" />}
    </svg>
  );
}
