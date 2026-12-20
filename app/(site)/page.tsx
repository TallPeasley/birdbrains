import Link from 'next/link';
import AccountCard from '@/components/AccountCard';
import HomeBinder, { type Kinds } from '@/components/site/HomeBinder';
import { Section } from '@/components/site/Page';
import { IS_LIVE } from '@/lib/api';
import { homeJsonLd } from '@/lib/seo';
import { SUBJECT_SAMPLES } from '@/lib/subjectSamples';

const FAQ: [q: string, a: string][] = [
  [
    'Which courses does Quark cover?',
    'Quark grades math from kindergarten to Grade 12. You pick your curriculum and grade, including Ontario, British Columbia, Alberta, Quebec and other provinces, US Common Core and state standards, the National Curriculum in England and GCSE, IB and AP, and Quark pitches the diagnosis to that level. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest. Chemistry, physics, biology, English and history are next. Their mistake lists are drafted on the same six pillars, but Quark does not grade them yet.',
  ],
  ['Do I need an account to try it?', 'No. The How it works page has the student and parent screens built in with a sample quiz, so you can click through everything first. Nothing is saved.'],
  ['Does it give the answers?', 'It shows where the working went off track and what kind of mistake it was, then builds practice to fix it. The goal is understanding, not a finished answer key.'],
  [
    'What does it cost?',
    'Free includes 10 uploads a month, step-by-step diagnosis, practice worksheets and mastery charts. Premium ($15/month) adds unlimited uploads, deeper diagnosis, mood-aware practice and level forecasts. Max ($29/month) adds textbook help, Google Classroom sync and class reports. See the plans page for details.',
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

/** Math shows hand-picked examples marked slip or gap; the other subjects show one from the grader's own list. */
const ASK_OTHERS: Record<string, string> = { Calculation: 'Are the facts and numbers right?', 'Test habits': 'Did you finish and check?' };
const BINDER_KINDS: Kinds = Object.fromEntries(SUBJECT_SAMPLES.map((s) => [s.id, {
  count: s.codeCount,
  rows: KINDS.map(([name, ask, example, tag], i) => (s.live ? { name, ask, example, tag } : { name, ask: ASK_OTHERS[name] ?? ask, example: `${s.perPillar[i].mistake}.` })),
}]));

export default function HomePage() {
  return (
    <>
      {/* schema.org data (organization, app, plans, these questions) for search engines. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(FAQ)).replace(/</g, '\\u003c') }} />
      <HomeBinder kinds={BINDER_KINDS} />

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
