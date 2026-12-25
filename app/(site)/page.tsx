import Link from 'next/link';
import AccountCard from '@/components/AccountCard';
import HomeBinder, { type Kinds } from '@/components/site/HomeBinder';
import { Section } from '@/components/site/Page';
import { IS_LIVE } from '@/lib/api';
import { homeJsonLd } from '@/lib/seo';
import { SUBJECT_SAMPLES } from '@/lib/subjectSamples';

const FAQ: [q: string, a: string][] = [
  ['What can I keep in a binder?', 'Notes, worksheets, marked tests, essays and handouts, as photos, PDF, Word or PowerPoint files. There is no limit on how much you save. Work stays until you delete it, or until a date you pick, and moves up with you when you change grade.'],
  [
    'Which courses does Quark cover?',
    'Math, biology, chemistry, physics, Earth science, English, and history, geography and civics, from kindergarten to Grade 12. You pick your curriculum and grade, including Ontario, British Columbia, Alberta, Quebec and other provinces, US Common Core and state standards, the National Curriculum in England and GCSE, IB and AP, and Quark pitches the diagnosis to that level. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest. The other subjects are newer, so check their results with more care. Practice worksheets are made for math only so far.',
  ],
  ['Do I need an account to try it?', 'No. The How it works page has the student and parent screens built in with a sample quiz, so you can click through everything first. Nothing is saved.'],
  ['Does it give the answers?', 'It shows where the working went off track and what kind of mistake it was, then builds practice to fix it. The goal is understanding, not a finished answer key.'],
  [
    'What does it cost?',
    'Binders are free, with unlimited saving. Only AI homework checks are limited: Free includes 10 a month, with practice worksheets and mastery charts. Premium ($15/month) adds unlimited checks, deeper diagnosis, mood-aware practice and level forecasts. Max ($29/month) adds textbook help, Google Classroom sync and class reports. See the plans page for details.',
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
/** Essays: these three kinds have names of their own, so the question fits the name. */
const ASK_WRITING: Record<string, string> = {
  ...ASK_OTHERS,
  Strategy: 'Is there a clear point, in a clear order?',
  Procedure: 'Is it backed up, and is the proof explained?',
  Calculation: 'Are the small details right?',
  Communication: 'Is it easy to follow?',
};
const BINDER_KINDS: Kinds = Object.fromEntries(SUBJECT_SAMPLES.map((s) => [s.id, {
  count: s.codeCount,
  rows: KINDS.map(([name, ask, example, tag], i) => (s.id === 'math' ? { name, ask, example, tag } : { name: s.perPillar[i].kind, ask: (['english', 'history'].includes(s.id) ? ASK_WRITING[name] : ASK_OTHERS[name]) ?? ask, example: `${s.perPillar[i].mistake}.` })),
}]));

export default function HomePage() {
  return (
    <>
      {/* schema.org data (organization, app, plans, these questions) for search engines. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(FAQ)).replace(/</g, '\\u003c') }} />
      <HomeBinder kinds={BINDER_KINDS} />

      <Section id="privacy-heading" title="Names are blurred unless you say not to." split>
        <ul className="qs-rows text-xl">
          <li>Location and camera details are removed from every photo.</li>
          <li>Your work, results and analysis stay in Canada.</li>
          <li>You decide how long each page is kept.</li>
          <li>Photos sent to be checked are always blurred first.</li>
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
            <h2 id="start-heading" className={`qs-h1 ${IS_LIVE ? 'lg:!text-[4.5rem]' : ''}`}>Start with what’s in your bag.</h2>
            <p className="qs-lede mt-6">Save last week’s notes, an old test or tonight’s worksheet, and the binder has begun. Or open the sample binders first, with no account.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link href="/demo" className="qs-btn">Open the sample binders</Link>
              <Link href="/plans" className="qs-link py-2">Compare plans</Link>
            </div>
          </div>
          {IS_LIVE && <div className="qs-forms qs-sheet"><AccountCard /></div>}
        </div>
      </section>
    </>
  );
}
