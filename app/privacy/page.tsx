import Link from 'next/link';
import { Clock, EyeOff, Lock, MapPin, MapPinOff, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { ExploreGrid, InfoHero, InfoSection, pageMeta } from '@/components/info/InfoPage';
import Reveal from '@/components/home/Reveal';

export const metadata = pageMeta(
  '/privacy',
  'Privacy and safety',
  'What happens to a photo you send Quark: names masked, location data stripped, kept in Canada, deleted after 90 days, and deletable at any time.',
);

/**
 * Plain-language summary of how Quark handles student work. Every line here must match
 * docs/legal/privacy-policy.md and what is deployed; the full policy is still a draft.
 */
const PHOTO_JOURNEY = [
  { icon: MapPinOff, title: 'Location data stripped', body: 'Location, camera and other hidden details are removed from every photo as it arrives.' },
  { icon: EyeOff, title: 'Names masked', body: 'Names, emails and phone numbers written on the page are blurred before the photo is saved or read.' },
  { icon: UserCheck, title: 'A code, not a name', body: 'The page is read under a random student code, never a name.' },
  { icon: MapPin, title: 'Kept in Canada', body: 'Photos, results and the analysis are stored and processed in Canada (Montréal).' },
  { icon: Clock, title: 'Deleted after 90 days', body: 'Photos are deleted automatically 90 days after upload. Results and progress stay so you can see change over time.' },
];

const PROMISES = [
  'No ads, and no advertising profiles.',
  'We do not sell personal information.',
  'Photos open only for the signed-in student and their linked parent.',
  'Information is encrypted in transit and at rest.',
  'Each family’s and each school’s records are kept separate.',
];

export default function PrivacyPage() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <InfoHero
        eyebrow="Privacy and safety"
        title="Private by design."
        lede="Quark is built for students, so it collects as little as it can: an account, photos of schoolwork, and the results made from them. Here is what happens to a photo, step by step."
      />

      <InfoSection id="journey-heading" n={1} title="What happens to a photo">
        <ol className="boson-cells sm:grid-cols-2 lg:grid-cols-5">
          {PHOTO_JOURNEY.map(({ icon: Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 80} className="p-5">
              <div>
                <span className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="boson-coord">{String(i + 1).padStart(2, '0')}</span>
                </span>
                <p className="mt-4 font-display font-bold tracking-display text-slate-900">{title}</p>
                <p className="mt-1.5 text-sm text-slate-600">{body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </InfoSection>

      <InfoSection id="control-heading" n={2} title="You stay in control">
        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal className="card p-6">
            <p className="flex items-center gap-2 font-display text-lg font-bold tracking-display text-slate-900">
              <Trash2 className="h-5 w-5 text-emerald-600" aria-hidden /> Delete everything, any time
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              “Delete my data” in Settings removes a student’s photos, results, progress, worksheets and account. A linked
              parent can do this for their child.
            </p>
          </Reveal>
          <Reveal delay={90} className="card p-6">
            <p className="flex items-center gap-2 font-display text-lg font-bold tracking-display text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden /> Our promises
            </p>
            <ul className="mt-3 space-y-2">
              {PROMISES.map((p) => (
                <li key={p} className="flex gap-2 text-sm text-slate-600">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal className="mt-4">
          <p className="text-sm text-slate-500">
            Results are made automatically and can be wrong. Teachers using Quark with their school’s systems can read{' '}
            <Link href="/schools" className="btn-link">
              how school connections are kept safe
            </Link>
            . Questions about cookies, your data or accessibility are answered in the{' '}
            <Link href="/faq" className="btn-link">
              FAQ
            </Link>
            , where you can also send us a message.
          </p>
        </Reveal>
      </InfoSection>

      <ExploreGrid current="/privacy" title="Keep exploring" />
    </div>
  );
}
