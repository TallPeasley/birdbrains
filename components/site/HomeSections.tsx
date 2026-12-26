import type { ReactNode } from 'react';
import Link from 'next/link';
import { SAMPLE } from '@/lib/homeSample';
import FindTheStep from './FindTheStep';
import { Hand, Ring } from './Hand';
import HintLadder from './HintLadder';
import { Section } from './Page';
import WorksheetTry from './WorksheetTry';

export type Kind = { name: string; ask: string; example: string; tag: 'Slip' | 'Real gap' };

const lostTo = SAMPLE.tests.map(([, , kind]) => kind);
const count = (kind: string) => lostTo.filter((k) => k === kind).length;
const main = lostTo.reduce((a, b) => (count(b) > count(a) ? b : a));

/** Everything under the opening: what the binder does by itself, then the same math example followed through. */
export default function HomeSections({ kinds }: { kinds: Kind[] }) {
  return (
    <>
      <section className="qs-section border-t-2 border-[color:var(--ink)]" aria-labelledby="builds-heading">
        <div className="qs-wrap qs-split">
          <h2 id="builds-heading" className="qs-h2">You send the page. The binder does the rest.</h2>
          <div>
            <dl className="qs-rows">
              <InfoRow term="Reads">Every line you wrote, and names the page by its topic.</InfoRow>
              <InfoRow term="Solves">Each question from scratch. You see its steps and its answer next to yours. For writing, it lists what a strong answer needs.</InfoRow>
              <InfoRow term="Finds">The first line that went wrong, and whether it was a slip or a real gap.</InfoRow>
              <InfoRow term="Files">Works out the subject and puts the page in that binder: math, sciences, English or history. You can change it.</InfoRow>
              <InfoRow term="Remembers">Which mistakes keep coming up, with a link back to every page they’re on.</InfoRow>
              <InfoRow term="Keeps">Notes, tests and handouts too. Saving is unlimited and never uses an AI check.</InfoRow>
            </dl>
            <p className="mt-6"><Link href="/subjects" className="qs-link py-2">See every subject and curriculum</Link></p>
          </div>
        </div>
      </section>

      <section className="qs-section" aria-labelledby="kind-heading">
        <div className="qs-wrap">
          <h2 id="kind-heading" className="qs-h2 max-w-[14em]">Two wrong answers can need very different help.</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-20">
            <WrongAnswer title="A slip" example={SAMPLE.slip}>You know how to do this and lost it for a second. A quick check is enough.</WrongAnswer>
            <WrongAnswer title="A real gap" example={SAMPLE.gap}>The idea behind it needs another look. More of the same homework won’t fix it.</WrongAnswer>
          </div>
          <p className="qs-lede mt-12">Quark tells you which one it was, so a careless mistake never looks like you don’t get it.</p>
        </div>
      </section>

      <section className="qs-section qs-pad" data-paper="math" aria-labelledby="find-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <h2 id="find-heading" className="qs-h1">Can you find it first?</h2>
          <FindTheStep {...SAMPLE.find} />
        </div>
      </section>

      <Section id="kinds-heading" title="Every mistake is one of six kinds." sub="Each kind gets fixed a different way. The same six work for every subject." split>
        <dl className="qs-rows">
          {kinds.map(({ name, ask, example, tag }) => (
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

      <section className="qs-section" data-paper="math" aria-labelledby="sheet-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="sheet-heading" className="qs-h2">Then it writes a worksheet from your mistake.</h2>
            <p className="qs-lede mt-6">Every math page with a mistake gets its own worksheet, made overnight. It starts from your own line of working. This one comes from the page at the top.</p>
            <p className="qs-body mt-4">Extra practice runs from easy to hard, online or as a PDF. Worksheets are for math only so far.</p>
            <p className="mt-6"><Link href="/families" className="qs-link py-1">What students and parents get</Link></p>
          </div>
          <WorksheetTry {...SAMPLE.sheet} wrote={SAMPLE.hero.lines[SAMPLE.hero.wrong]} />
        </div>
      </section>

      <Section id="hints-heading" title="Stuck on homework? Hints, not answers." sub="Send up to 10 textbook pages. Quark finds each problem and gives one hint at a time, so you try every step before seeing the next. Textbook help comes with Max." split>
        <HintLadder {...SAMPLE.hints} />
      </Section>

      <section className="qs-section" data-paper="math" aria-labelledby="pattern-heading">
        <div className="qs-wrap qs-split qs-split--even">
          <div>
            <h2 id="pattern-heading" className="qs-h2">One test is a mark. A full binder shows the pattern.</h2>
            <p className="qs-lede mt-6">Binders grow with you, from kindergarten to Grade 12. Each one counts the mistakes on your checked pages, shows which ones keep coming up, and links back to every page they’re on. Parents can link with a code and follow along.</p>
            <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
              <Link href="/families" className="qs-link py-1">For students and parents</Link>
              <Link href="/schools" className="qs-link py-1">For teachers and schools</Link>
            </p>
          </div>
          <div className="qs-sheet">
            <table className="qs-grades w-full text-left">
              <caption className="qs-h3 pb-4 text-left font-extrabold">Sample: Alex’s last five math grades</caption>
              <thead>
                <tr className="border-b-2 border-[color:var(--ink)] align-bottom">
                  <th scope="col" className="font-semibold">Test</th>
                  <th scope="col" className="font-semibold">Marks lost to</th>
                  <th scope="col" className="font-semibold">Grade</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE.tests.map(([name, grade, kind]) => (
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

function WrongAnswer({ title, example: [start, ringed, why], children }: { title: string; example: [string, string, string]; children: ReactNode }) {
  return (
    <div>
      <p className="qs-hand qs-hand-xl"><Hand>{start}</Hand> <Ring><Hand>{ringed}</Hand></Ring></p>
      <h3 className="qs-h3 mt-4">{title}</h3>
      <p className="qs-body mt-2"><strong>{why}</strong> {children}</p>
    </div>
  );
}
