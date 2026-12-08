import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Camera,
  ChartLine,
  HeartHandshake,
  History,
  Layers,
  Link2,
  Presentation,
  QrCode,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ExploreGrid, FeatureCard, InfoHero, InfoSection, pageMeta } from '@/components/info/InfoPage';
import Reveal from '@/components/home/Reveal';

export const metadata = pageMeta(
  '/families',
  'For students and parents',
  'The Quark student portal, practice worksheets, textbook help and the parent view: what each one does and which plan it comes with.',
);

const WORKSHEET_STEPS = [
  { n: 1, title: 'See what went wrong', body: 'Your own line of working, next to the right way.' },
  { n: 2, title: 'Fix it with help', body: 'Fill in the blanks of a guided example, checked as you go.' },
  { n: 3, title: 'Try one on your own', body: 'A fresh problem, with a short checklist to check yourself.' },
  { n: 4, title: 'Extra practice', body: 'More problems from warm-up to stretch, online or as a PDF with answers.' },
];

export default function FamiliesPage() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <InfoHero
        eyebrow="For students and parents"
        title="Know what to practise tonight."
        lede="Students get a diagnosis of their own work and a worksheet built from it. Parents get a clear view of progress without sitting over the homework."
      >
        <Link href="/how-it-works" className="btn btn-lg btn-primary">
          See the student and parent views <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
        <Link href="/plans" className="btn btn-lg btn-secondary">
          Compare plans
        </Link>
      </InfoHero>

      <InfoSection id="portal-heading" n={1} title="The student portal" sub="It opens on today’s worksheet. Everything else is one tap away.">
        <div className="grid gap-4 md:grid-cols-3">
          <FeatureCard
            icon={Camera}
            title="Grade a worksheet photo"
            plan="Free"
            body="Snap up to 6 pages of handwritten work. Quark checks each photo is sharp enough, reads every step and sorts each mistake into the six pillars."
            points={['10 uploads a month on Free, unlimited on Premium', 'Later steps keep their credit when an early slip carries through']}
          />
          <FeatureCard
            icon={Presentation}
            title="Practice from slides"
            plan="Premium"
            delay={90}
            body="Upload your teacher’s PowerPoint, a PDF booklet or long screenshots, and get practice problems from them."
            points={['Up to 25 files at once', 'Problems run from warm-up to stretch']}
          />
          <FeatureCard
            icon={BookOpen}
            title="Textbook help"
            plan="Max"
            delay={180}
            body="Send textbook pages or screenshots. Quark finds each problem and gives hints one at a time, without handing over the answer."
            points={['Up to 10 pages at once', 'Ends with a way to check your own answer']}
          />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <FeatureCard
            icon={History}
            title="Upload history"
            plan="Free"
            body="Every past upload and its diagnosis, newest first. Something read wrong? Add another photo of the same page and Quark updates the result without using another upload."
          />
          <FeatureCard
            icon={QrCode}
            title="Phone or computer"
            plan="Free"
            delay={90}
            body="On a computer, scan a QR code to take the photos with your phone. Quark can also be added to your phone’s home screen like an app."
          />
        </div>
      </InfoSection>

      <InfoSection
        id="worksheet-heading"
        n={2}
        title="A worksheet built from your mistakes"
        sub="Every upload with a mistake gets its own worksheet, made overnight. It always starts from your work, not a textbook’s."
      >
        <ol className="boson-cells sm:grid-cols-2 lg:grid-cols-4">
          {WORKSHEET_STEPS.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 80} className="p-5 sm:p-6">
              <div>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 font-mono text-sm font-semibold text-white">{s.n}</span>
                <p className="mt-4 font-display text-lg font-bold tracking-display text-slate-900">{s.title}</p>
                <p className="mt-1.5 text-sm text-slate-600">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <FeatureCard
            icon={Sparkles}
            title="Quirks: credit for what went right"
            plan="Free"
            body="Every pillar has four checks, like “Showed every step” or “Checked the answer”. Meet most of them and you earn that pillar’s quirk. Miss most and it shows as one to work on."
          />
          <FeatureCard
            icon={HeartHandshake}
            title="Practice that reads the room"
            plan="Premium"
            delay={90}
            body="Cross-outs, cramped writing and hesitation can show frustration or rushing. Practice then adapts."
            points={['Small steps and a calmer tone when it’s frustrating', '“Check your work” stops when rushing shows', 'Hints fade as confidence grows', 'Visual tools: area diagrams, sign-tracking boxes, fact sprints']}
          />
        </div>
      </InfoSection>

      <InfoSection id="parents-heading" n={3} title="For parents" sub="Follow along without needing to know the math yourself.">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            icon={Link2}
            title="Link with a code"
            plan="Free"
            body="Your child shares the 8-character parent link code from their account. Link more than one child to the same parent account."
          />
          <FeatureCard
            icon={Layers}
            title="Progress and mistakes"
            plan="Free"
            delay={70}
            body="See every upload, the mistakes broken down by pillar, and the worksheet made from it."
          />
          <FeatureCard
            icon={ChartLine}
            title="Forecasts and mastery"
            plan="Premium"
            delay={140}
            body="Mastery per strand over time, and a forecast named in your curriculum, like EQAO Levels 1 to 4 in Ontario."
          />
          <FeatureCard
            icon={Bell}
            title="Frustration alerts and home tips"
            plan="Premium"
            delay={210}
            body="Find out which topics are frustrating, with one simple way to help at home."
          />
        </div>
        <Reveal className="mt-4 flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          <p>
            A linked parent can delete their child’s photos, results and account at any time.{' '}
            <Link href="/privacy" className="btn-link">
              How Quark handles photos
            </Link>
          </p>
        </Reveal>
      </InfoSection>

      <ExploreGrid current="/families" title="Keep exploring" />
    </div>
  );
}
