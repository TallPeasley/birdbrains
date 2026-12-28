import Link from 'next/link';
import type { ReactNode } from 'react';
import { Hand, Ring } from '@/components/site/Hand';
import { NextStep, PageHead, Row, Section, pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/families',
  'For students and parents',
  'One binder per subject that keeps a student’s work from grade to grade, with AI homework checks, practice worksheets and a parent view. What each part does and which plan it comes with.',
);

/** Sample only: the check names are the real ones from quirks.json. Three of four met earns the quirk. */
const CHECKS: [name: string, met: boolean][] = [
  ['Checked the answer', false],
  ['Answered every part', true],
  ['Kept going', true],
  ['Caught your own mistake', true],
];

const ADAPTS: [when: string, then: string][] = [
  ['When it’s frustrating', 'Small steps and a calmer tone'],
  ['When rushing shows', 'Stops that say “Check your work”'],
  ['As confidence grows', 'Hints fade'],
  ['Visual tools', 'Area diagrams, sign-tracking boxes and fact sprints'],
];

export default function FamiliesPage() {
  return (
    <>
      <PageHead title="All their schoolwork, in binders that grow with them." lede="Students keep their notes, tests and worksheets in one binder per subject, and get their work checked when they want it. Parents see progress without sitting over the homework.">
        <Link href="/demo" className="qs-btn">Open the sample binders</Link>
        <Link href="/plans" className="qs-btn qs-btn--line">Compare plans</Link>
        <a href="#parents-heading" className="qs-link py-2">Skip to the parent part</a>
      </PageHead>

      <Section id="portal-heading" title="The binders" sub="They open first when a student signs in. Everything else is one tap away." split>
        <div className="qs-rows">
          <Row title="Save anything" plan="Free">
            <p>Notes, blank worksheets, old tests, essays and handouts, as photos, PDF, Word or PowerPoint files. Quark keeps them as they are, without checking them.</p>
            <p className="mt-2">No limit on any plan. Keep it until you delete it, or pick 30 days, 90 days or a year. You also choose whether names in photos are blurred.</p>
          </Row>
          <Row title="Take pages out" plan="Free">
            Tick the pages you want and download copies, one or many at once. The originals stay on the rings.
          </Row>
          <Row title="Grade to grade" plan="Free">
            Each page remembers the grade it was filed in. Move up a year and last year’s work is still there, one tap away.
          </Row>
          <Row title="Have homework checked" plan="Free">
            <p>Snap up to 6 pages of handwritten work. Quark checks each photo is sharp enough, works out the subject, reads every step and sorts each mistake into the six pillars. Later steps keep their credit when an early slip carries through. The page is filed in that subject’s binder, and you can change the subject if it’s wrong.</p>
            <p className="mt-2">10 AI checks a month on Free, unlimited on Premium.</p>
          </Row>
          <Row title="What keeps coming up" plan="Free">
            Quark compares your last five checked pages in a binder and shows any mistake that is on more than one, with links to the pages. Something read wrong? Add another photo of the same page and it updates the result without using another check.
          </Row>
          <Row title="Phone or computer" plan="Free">
            On a computer, scan a QR code to take the photos with your phone. You can also add Quark to your phone’s home screen like an app.
          </Row>
          <Row title="Practice from slides" plan="Premium">
            Upload your teacher’s PowerPoint, a PDF booklet or long screenshots, up to 25 files at once. You get practice problems from them, from warm-up to stretch.
          </Row>
          <Row title="Textbook help" plan="Max">
            Send up to 10 textbook pages or screenshots at once. Quark finds each problem and gives hints one at a time, without handing over the answer. It ends with a way to check your own answer.
          </Row>
        </div>
      </Section>

      <Section id="worksheet-heading" title="A worksheet built from your mistakes" sub="Every math page with a mistake gets its own worksheet, made overnight. It always starts from your work, not a textbook’s." tint>
        <div className="qs-sheet">
          <p className="font-semibold">Sample worksheet. The question was: solve <span className="whitespace-nowrap">5 − 2(x − 3) = 1</span>.</p>
          <ol className="mt-5 border-t-2 border-[color:var(--ink)]">
            <Step n={1} title="See what went wrong" body="Your own line of working, next to the right way.">
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <p><span className="mb-2 block font-semibold">You wrote</span><span className="qs-hand ml-[.6em] inline-block text-[1.6rem]"><Ring><Hand>5 − 2x − 6 = 1</Hand></Ring></span></p>
                <p><span className="mb-2 block font-semibold">The right way</span><span className="qs-hand inline-block text-[1.6rem]"><Hand>5 − 2x + 6 = 1</Hand></span></p>
              </div>
              <p className="qs-hand qs-red mt-3 text-xl">−2 × −3 = +6. Watch the second sign.</p>
            </Step>
            <Step n={2} title="Fix it with help" body="Fill in the blanks of a guided example, checked as you go.">
              <p className="qs-hand text-[1.6rem]"><Hand>7 − 3(x − 2) = 1</Hand></p>
              <p className="qs-hand mt-2 text-[1.6rem]">7 − 3x + <span className="mx-1 inline-block min-w-[3.5rem] rounded-md border-2 border-[color:var(--ink)] text-center leading-[1.6]"><span className="sr-only">blank filled in with </span>6</span> = 1</p>
              <p className="mt-3 font-semibold">Correct. −3 × −2 = +6.</p>
            </Step>
            <Step n={3} title="Try one on your own" body="A fresh problem, with a short checklist to check yourself.">
              <p className="qs-hand text-[1.6rem]"><Hand>9 − 4(x − 1) = 5</Hand></p>
              <ul className="mt-3 grid gap-2">
                {['I multiplied both terms in the bracket.', 'I checked the sign of each one.', 'I put my x back into the question.'].map((t) => (
                  <li key={t} className="flex gap-3"><span className="mt-[.3em] h-[1.1rem] w-[1.1rem] flex-none border-2 border-[color:var(--ink)]" aria-hidden />{t}</li>
                ))}
              </ul>
            </Step>
            <Step n={4} title="Extra practice" body={<>More problems from <span className="whitespace-nowrap">warm-up</span> to stretch, online or as a PDF with answers.</>}>
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <p><span className="mb-1 block font-semibold">Warm-up</span><span className="qs-hand text-[1.6rem]"><Hand>−2(x − 5) = 4</Hand></span></p>
                <p><span className="mb-1 block font-semibold">Stretch</span><span className="qs-hand text-[1.6rem]"><Hand>4 − 3(2x − 1) = x</Hand></span></p>
              </div>
            </Step>
          </ol>
        </div>
      </Section>

      <section className="qs-section" aria-labelledby="quirks-heading">
        <div className="qs-wrap grid gap-x-20 gap-y-16 lg:grid-cols-2">
          <div>
            <h2 id="quirks-heading" className="qs-h2">Quirks: credit for what went right</h2>
            <p className="qs-tag mt-4">Free</p>
            <p className="qs-body mt-2">Every pillar has four checks. Meet most of them and you earn that pillar’s quirk. Miss most and it shows as one to work on.</p>
            <p className="mt-8 font-bold">Sample: Test habits</p>
            <ul className="mt-2">
              {CHECKS.map(([name, met]) => (
                <li key={name} className="flex items-baseline justify-between gap-6 border-b border-[color:var(--edge)] py-2.5">
                  <span>{name}</span><span className={met ? 'font-bold' : ''}>{met ? 'Met' : 'Missed'}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4"><span className="qs-tag mr-2">Quirk earned</span> Three of four checks met.</p>
          </div>
          <div>
            <h2 id="adapts-heading" className="qs-h2">Practice that reads the room</h2>
            <p className="qs-tag mt-4">Premium</p>
            <p className="qs-body mt-2">Cross-outs, cramped writing and hesitation can show frustration or rushing. Practice then adapts.</p>
            <dl className="mt-8 grid gap-5">
              {ADAPTS.map(([when, then]) => (
                <div key={when}><dt className="font-bold">{when}</dt><dd>{then}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="qs-section qs-tint" aria-labelledby="parents-heading">
        <div className="qs-wrap">
          <div className="qs-split qs-split--even">
            <div>
              <h2 id="parents-heading" className="qs-h1 scroll-mt-10">For parents</h2>
              <p className="qs-lede mt-6">Follow along without needing to know the math yourself.</p>
              <div className="mt-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 className="qs-h3">Link with a code</h3>
                <span className="qs-tag">Free</span>
              </div>
              <p className="qs-body mt-2">Your child shares the 8-character parent link code from their account. You can link more than one child to the same parent account.</p>
            </div>
            <div className="qs-sheet">
              <p className="font-semibold">Sample code</p>
              <p className="qs-hand mt-4 text-2xl">Here’s my Quark code:</p>
              <p className="qs-hand mt-1 text-[clamp(2.25rem,5vw,4rem)] leading-tight tracking-[.06em]">DBLE7QA2</p>
              <p className="mt-6 border-t border-[color:var(--edge)] pt-5">Enter it in your parent account, and their results show up there.</p>
            </div>
          </div>
          <div className="qs-rows mt-16">
            <ParentRow title="Progress and mistakes" plan="Free">See every checked page, the mistakes broken down by pillar, and the worksheet made from each math page.</ParentRow>
            <ParentRow title="Mastery charts" plan="Free">Mastery per strand over time, from every graded upload.</ParentRow>
            <ParentRow title="Level forecast" plan="Premium">A forecast named in your curriculum, like EQAO Levels 1 to 4 in Ontario.</ParentRow>
            <ParentRow title="Frustration alerts and home tips" plan="Premium">Find out which topics are frustrating, with one simple way to help at home.</ParentRow>
          </div>
          <p className="qs-body mt-8">
            A linked parent can delete their child’s photos, results and account at any time.{' '}
            <Link href="/privacy" className="qs-link">How Quark handles photos</Link>
          </p>
        </div>
      </section>

      <NextStep title="See both views with a sample quiz." links={[['/plans', 'Compare plans'], ['/privacy', 'Privacy']]} />
    </>
  );
}

/** One ruled part of the sample worksheet: what it's for on the left, the work itself on the right. */
function Step({ n, title, body, children }: { n: number; title: string; body: ReactNode; children: ReactNode }) {
  return (
    <li className="grid gap-x-14 gap-y-5 border-b border-[color:var(--edge)] py-8 last:border-0 last:pb-0 lg:grid-cols-[5fr_7fr]">
      <div>
        <h3 className="qs-h3">{n}. {title}</h3>
        <p className="qs-body mt-2">{body}</p>
      </div>
      <div>{children}</div>
    </li>
  );
}

function ParentRow({ title, plan, children }: { title: string; plan: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-2 lg:grid-cols-[22rem_1fr_6rem] lg:items-baseline">
      <h3 className="qs-h3">{title}</h3>
      <p className="qs-tag lg:order-last lg:text-right">{plan}</p>
      <p className="qs-body">{children}</p>
    </div>
  );
}
