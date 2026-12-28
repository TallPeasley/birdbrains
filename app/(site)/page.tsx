import Link from 'next/link';
import AccountCard from '@/components/AccountCard';
import HomeHero from '@/components/site/HomeHero';
import HomeSections, { type Kind } from '@/components/site/HomeSections';
import { Section } from '@/components/site/Page';
import { IS_LIVE } from '@/lib/api';
import { homeJsonLd } from '@/lib/seo';

const FAQ: [q: string, a: string][] = [
  ['What can I keep in a binder?', 'Notes, worksheets, marked tests, essays and handouts, as photos, PDF, Word or PowerPoint files. There is no limit on how much you save. Work stays until you delete it, or until a date you pick, and moves up with you when you change grade.'],
  [
    'Which courses does Quark cover?',
    'Math, biology, chemistry, physics, Earth science, English, and history, geography and civics, from kindergarten to Grade 12. You pick your curriculum and grade, including Ontario, British Columbia, Alberta, Quebec and other provinces, US Common Core and state standards, the National Curriculum in England and GCSE, IB and AP, and Quark pitches the diagnosis to that level. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest. The other subjects are newer, so check their results with more care. Practice worksheets are made for math only so far.',
  ],
  ['Do I need an account to try it?', 'No. The How it works page has the student and parent screens built in with sample work, so you can click through everything first. Nothing is saved.'],
  ['Does it solve my homework for me?', 'It solves the questions you’ve tried. Send a page with your working on it, and Quark works out each question itself, then shows its steps and answer next to yours. A page with no work on it isn’t solved. Textbook help gives hints only, never the answer. For essays, it lists what a strong answer needs and doesn’t write one.'],
  ['What does the binder do by itself?', 'Send a photo and Quark works out the subject, names the page by its topic, files it, finds the mistakes, counts the ones that keep coming up, and for math makes a practice worksheet overnight. Work you save without a check is filed too, but not read or marked.'],
  [
    'What does it cost?',
    'Binders are free, with unlimited saving. Only AI homework checks are limited: Free includes 10 a month, with practice worksheets and mastery charts. Premium ($15/month) adds unlimited checks, deeper diagnosis, mood-aware practice and level forecasts. Max ($29/month) adds textbook help, Google Classroom import (beta) and class reports. See the plans page for details.',
  ],
];

const KINDS: Kind[] = [
  { name: 'Concepts', ask: 'Do you get the idea?', example: 'Thinking a bigger denominator means a bigger fraction.', tag: 'Real gap' },
  { name: 'Strategy', ask: 'Did you pick the right way in?', example: 'Adding when the question needed a ratio.', tag: 'Real gap' },
  { name: 'Procedure', ask: 'Did you follow the steps?', example: 'Dropping a minus sign halfway through.', tag: 'Slip' },
  { name: 'Calculation', ask: 'Is the arithmetic right?', example: 'Writing 7 × 8 = 54.', tag: 'Slip' },
  { name: 'Communication', ask: 'Did you answer what was asked?', example: 'A correct number with no units.', tag: 'Slip' },
  { name: 'Test habits', ask: 'Did you check it makes sense?', example: 'A ball that ends up below the ground.', tag: 'Real gap' },
];

export default function HomePage() {
  return (
    <>
      {/* schema.org data (organization, app, plans, these questions) for search engines. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(FAQ)).replace(/</g, '\\u003c') }} />
      <HomeHero />
      <HomeSections kinds={KINDS} />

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

      <section className="qs-section" data-paper="math" aria-labelledby="faq-heading">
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
