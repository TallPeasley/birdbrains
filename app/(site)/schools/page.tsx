import Link from 'next/link';
import SampleClassBook from '@/components/site/SampleClassBook';
import { NextStep, PageHead, Section, pageMeta, type Plan } from '@/components/site/Page';

export const metadata = pageMeta(
  '/schools',
  'For teachers and schools',
  'Class-wide patterns across the six pillars, class reports, and Google Classroom import (beta). Canvas and Brightspace are coming soon.',
);

/** Keep in step with docs/LMS.md, lib/plans.ts and what is deployed. */
const INTEGRATIONS: { name: string; status: 'Beta' | 'Coming soon' | 'Planned'; plan?: Plan; body: string; points: string[] }[] = [
  {
    name: 'Google Classroom',
    status: 'Beta',
    plan: 'Max',
    body: 'Connect your classes, bring in your students, assignments and grades, and import the photos and PDF scans students handed in. Quark checks each one.',
    points: [
      'Students see their Classroom assignments in Quark.',
      'Quark can read the grades you returned in Classroom. Google doesn’t let Quark send scores back.',
      'Places are limited while Google reviews Quark, so teachers sign up to test.',
    ],
  },
  {
    name: 'Brightspace (D2L)',
    status: 'Coming soon',
    plan: 'Premium',
    body: 'Import hand-ins from an assignment folder and send scores back as draft feedback that you publish yourself.',
    points: ['Set up once per school with your Brightspace admin.', 'Staff and students can sign in with their school account.'],
  },
  {
    name: 'Canvas',
    status: 'Coming soon',
    plan: 'Premium',
    body: 'Import hand-ins from an assignment and send scores and feedback back.',
    points: ['Set up once per school with your Canvas admin.', 'Staff and students can sign in with their school account.'],
  },
  {
    name: 'Microsoft Teams for Education',
    status: 'Planned',
    body: 'On the list after Canvas and Brightspace, along with opening Quark from inside Canvas or Brightspace.',
    points: [],
  },
];

const CLASS_VIEW: [title: string, body: string][] = [
  ['Class patterns', 'One view of the whole class across the six kinds of mistake. Spot the gap most students share, and who needs a hand.'],
  ['Class reports', 'Class-wide trends over time, and cohort reports you can share.'],
  ['Class join codes', 'Students join your class with a class code, with no email lists to manage.'],
];

const SETUP: [title: string, body: string][] = [
  ['A teacher asks to connect', 'They type the school’s Canvas or Brightspace address in Quark. If the school isn’t set up yet, Quark notes the request.'],
  ['Your admin registers Quark once', 'We send your LMS admin short steps. Quark asks only for the access it needs: courses, assignments, the class list and hand-ins.'],
  ['Every teacher can connect', 'Each teacher approves Quark the first time they connect, and can remove it from their LMS settings at any time.'],
  ['Import, diagnose, send back', 'Hand-ins come in, Quark diagnoses each one, and scores go back as feedback for you to review.'],
];

const SAFEGUARDS = [
  'Quark only ever talks to LMS sites a school has set up.',
  'School keys and teacher connections are encrypted before they are stored.',
  'Signing in with a school account keeps no LMS token: Quark reads who you are, then deletes it.',
  'Each school’s records are kept separate.',
];

export default function SchoolsPage() {
  return (
    <>
      <PageHead
        title="See where the whole class is slipping."
        lede="Quark reads the work students already hand in and sorts every mistake into six kinds, so you can tell a class-wide gap from a few careless slips and plan the next lesson around it."
      >
        <Link href="/teacher" className="qs-btn">Open the teacher hub</Link>
        <Link href="/how-it-works" className="qs-btn qs-btn--line">Try the sample</Link>
        <Link href="/plans" className="qs-link py-2">Compare plans</Link>
      </PageHead>

      <Section id="class-heading" title="Your class at a glance" sub="Read down a column to plan a lesson. Read along a row to help one student. The class view comes with Max." tint>
        <SampleClassBook />
        <dl className="mt-14 grid gap-x-12 gap-y-8 md:grid-cols-3">
          {CLASS_VIEW.map(([title, body]) => (
            <div key={title}>
              <dt className="qs-h3 font-extrabold">{title}</dt>
              <dd className="mt-2">{body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="lms-heading" title="Works with your school’s systems" sub="Bring in the work students already hand in, instead of collecting photos twice.">
        <ul className="qs-rows">
          {INTEGRATIONS.map(({ name, status, plan, body, points }) => (
            <li key={name} className="grid gap-x-12 gap-y-3 lg:grid-cols-[5fr_7fr]">
              <div>
                <h3 className="qs-h3">{name}</h3>
                <p className="mt-1"><span className="qs-tag">{status}</span>{plan && <span className="qs-tag ml-4">{plan} plan</span>}</p>
              </div>
              <div className="qs-body">
                <p>{body}</p>
                {points.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="setup-heading" title="Setting up Canvas or Brightspace" sub="Both are coming soon. Each school registers Quark on its own Canvas or Brightspace site. It takes your admin a few minutes, once." tint>
        <ol className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {SETUP.map(([title, body], i) => (
            <li key={title} className="border-t-2 border-[color:var(--ink)] pt-4">
              <span className="qs-h2 block font-extrabold" aria-hidden>{i + 1}</span>
              <h3 className="qs-h3 mt-4">{title}</h3>
              <p className="mt-2">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="safeguards-heading" title="Safeguards for schools" split>
        <ul className="space-y-5 text-xl">
          {SAFEGUARDS.map((s) => <li key={s} className="max-w-[38rem]">{s}</li>)}
        </ul>
        <p className="mt-8"><Link href="/privacy" className="qs-link py-2">How Quark handles student photos</Link></p>
      </Section>

      <NextStep title="See what a diagnosis looks like." links={[['/subjects', 'Subjects and curricula'], ['/faq', 'Questions']]} />
    </>
  );
}
