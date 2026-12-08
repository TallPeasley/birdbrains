import Link from 'next/link';
import { ArrowRight, ChartColumn, KeyRound, LayoutGrid, Lock, Plug, School, Send, Users } from 'lucide-react';
import { ExploreGrid, FeatureCard, InfoHero, InfoSection, PlanTag, pageMeta, type Plan } from '@/components/info/InfoPage';
import Reveal from '@/components/home/Reveal';

export const metadata = pageMeta(
  '/schools',
  'For teachers and schools',
  'Class-wide patterns across the six pillars, class reports, and Quark with Google Classroom (beta), Canvas and Brightspace.',
);

/** Keep in step with docs/LMS.md, lib/plans.ts and what is deployed. */
const INTEGRATIONS: { name: string; status: 'Beta' | 'Coming soon' | 'Planned'; plan?: Plan; body: string; points: string[] }[] = [
  {
    name: 'Google Classroom',
    status: 'Beta',
    plan: 'Max',
    body: 'Connect your classes and Quark pulls in the photos students hand in, with the diagnosis for each one.',
    points: [
      'Students see their Classroom assignments in Quark',
      'Grades stay in Classroom for now',
      'Places are limited while Google reviews Quark, so teachers sign up to test',
    ],
  },
  {
    name: 'Brightspace (D2L)',
    status: 'Coming soon',
    plan: 'Premium',
    body: 'Import hand-ins from an assignment folder and send scores back as draft feedback that you publish yourself.',
    points: ['Set up once per school with your Brightspace admin', 'Staff and students can sign in with their school account'],
  },
  {
    name: 'Canvas',
    status: 'Coming soon',
    plan: 'Premium',
    body: 'Import hand-ins from an assignment and send scores and feedback back.',
    points: ['Set up once per school with your Canvas admin', 'Staff and students can sign in with their school account'],
  },
  {
    name: 'Microsoft Teams for Education',
    status: 'Planned',
    body: 'On the list after Canvas and Brightspace, along with opening Quark from inside Canvas or Brightspace.',
    points: [],
  },
];

const SETUP = [
  { icon: Plug, title: 'A teacher asks to connect', body: 'They type the school’s Canvas or Brightspace address in Quark. If the school isn’t set up yet, Quark notes the request.' },
  { icon: KeyRound, title: 'Your admin registers Quark once', body: 'We send your LMS admin short steps. Quark asks only for the access it needs: courses, assignments, the class list and hand-ins.' },
  { icon: Users, title: 'Every teacher can connect', body: 'Each teacher approves Quark the first time they connect, and can remove it from their LMS settings at any time.' },
  { icon: Send, title: 'Import, diagnose, send back', body: 'Hand-ins come in, Quark diagnoses each one, and scores go back as feedback for you to review.' },
];

const SAFEGUARDS = [
  'Quark only ever talks to LMS sites a school has set up.',
  'School keys and teacher connections are encrypted before they are stored.',
  'Signing in with a school account keeps no LMS token: Quark reads who you are, then deletes it.',
  'Each school’s records are kept separate.',
];

export default function SchoolsPage() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <InfoHero
        eyebrow="For teachers and schools"
        title="See where the whole class is slipping."
        lede="Quark reads the work students already hand in and sorts every mistake into six pillars, so you can tell a class-wide gap from a few careless slips and plan the next lesson around it."
      >
        <Link href="/teacher" className="btn btn-lg btn-primary">
          Open the teacher hub <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
        <Link href="/plans" className="btn btn-lg btn-secondary">
          Compare plans
        </Link>
      </InfoHero>

      <InfoSection id="class-heading" n={1} title="Your class at a glance">
        <div className="grid gap-4 md:grid-cols-3">
          <FeatureCard
            icon={LayoutGrid}
            title="Class patterns across six pillars"
            plan="Max"
            body="One view of the whole class, pillar by pillar. Spot the gap most students share, and who needs a hand."
          />
          <FeatureCard
            icon={ChartColumn}
            title="Class reports over time"
            plan="Max"
            delay={90}
            body="Class-wide trends over time, and cohort reports you can share."
          />
          <FeatureCard
            icon={School}
            title="Class join codes"
            plan="Max"
            delay={180}
            body="Students join your class with a class code, with no email lists to manage."
          />
        </div>
      </InfoSection>

      <InfoSection
        id="lms-heading"
        n={2}
        title="Works with your school’s systems"
        sub="Bring in the work students already hand in, instead of collecting photos twice."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {INTEGRATIONS.map(({ name, status, plan, body, points }, i) => (
            <Reveal key={name} delay={(i % 2) * 90} className="card p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-display text-lg font-bold tracking-display text-slate-900">
                  <Plug className="h-4 w-4 text-indigo-600" aria-hidden />
                  {name}
                </span>
                <span className="flex gap-1.5">
                  <span className={`boson-badge ${status === 'Beta' ? 'boson-badge--accent' : ''}`}>{status}</span>
                  {plan && <PlanTag plan={plan} />}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{body}</p>
              {points.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600 marker:text-indigo-400">
                  {points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
        </div>
      </InfoSection>

      <InfoSection
        id="setup-heading"
        n={3}
        title="Setting up Canvas or Brightspace"
        sub="Each school registers Quark on its own Canvas or Brightspace site. It takes your admin a few minutes, once."
      >
        <ol className="boson-cells sm:grid-cols-2 lg:grid-cols-4">
          {SETUP.map(({ icon: Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 80} className="p-5 sm:p-6">
              <div>
                <span className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="boson-coord">STEP {String(i + 1).padStart(2, '0')}</span>
                </span>
                <p className="mt-4 font-display text-lg font-bold tracking-display text-slate-900">{title}</p>
                <p className="mt-1.5 text-sm text-slate-600">{body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
        <Reveal className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="flex items-center gap-2 font-display font-bold tracking-display text-slate-900">
            <Lock className="h-4 w-4 text-emerald-600" aria-hidden /> Safeguards for schools
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {SAFEGUARDS.map((s) => (
              <li key={s} className="text-sm text-slate-600">
                {s}
              </li>
            ))}
          </ul>
          <Link href="/privacy" className="btn-link mt-4 text-sm">
            How Quark handles student photos
          </Link>
        </Reveal>
      </InfoSection>

      <ExploreGrid current="/schools" title="Keep exploring" />
    </div>
  );
}
