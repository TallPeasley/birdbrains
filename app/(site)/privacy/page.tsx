import Link from 'next/link';
import SamplePhotoPrivacy from '@/components/site/SamplePhotoPrivacy';
import { NextStep, PageHead, Section, pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/privacy',
  'Privacy and safety',
  'What happens to work you send Quark: names in photos blurred, location data stripped, kept in Canada, and deletable at any time.',
);

/**
 * Plain-language summary of how Quark handles student work. Every line here must match
 * docs/legal/privacy-policy.md and what is deployed; the full policy is still a draft.
 */
const PHOTO_JOURNEY: [title: string, body: string][] = [
  ['Location data stripped', 'Location, camera and other hidden details are removed from every photo as it arrives.'],
  ['Names blurred', 'Names, emails and phone numbers written on the page are blurred before the photo is saved or read. You can turn this off for a photo you only want to save. Photos sent to be checked are always blurred.'],
  ['A code, not a name', 'The page is read under a random student code, never a name.'],
  ['Kept in Canada', 'Photos, results and the analysis are stored and processed in Canada (Montréal).'],
  ['Kept as long as you choose', 'Work stays in your binders until you delete it, or for 30 days, 90 days or a year if you pick that. You can delete any photo or saved page, or everything at once. Photos sent before binders arrived, and hand-ins a teacher imports, are still deleted after 90 days.'],
];

const PROMISES = [
  'No ads, and no advertising profiles.',
  'We do not sell personal information.',
  'Your work opens only for the signed-in student and their linked parent.',
  'Information is encrypted in transit and at rest.',
  'Each family’s and each school’s records are kept separate.',
];

export default function PrivacyPage() {
  return (
    <>
      <PageHead
        title="Private by design."
        lede="Quark is built for students, so it collects as little as it can: an account, the schoolwork you choose to keep, and the results made from it. Here is what happens to a photo, step by step."
      />

      <Section id="sample-heading" title="The math gets read. The name doesn’t." tint>
        <SamplePhotoPrivacy />
      </Section>

      <Section id="journey-heading" title="What happens to a photo" split>
        <ol className="qs-rows">
          {PHOTO_JOURNEY.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 sm:grid-cols-[4rem_1fr]">
              <span className="qs-h2 font-extrabold" aria-hidden>{i + 1}</span>
              <div>
                <h3 className="qs-h3">{title}</h3>
                <p className="qs-body mt-1">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="control-heading" title="You stay in control" tint>
        <div className="grid gap-x-20 gap-y-12 lg:grid-cols-2">
          <div>
            <h3 className="qs-h3">Delete everything, any time</h3>
            <p className="qs-lede mt-3">
              “Delete my data” in Settings removes a student’s photos, saved files, results, progress, worksheets and account. A linked parent can do this for their child.
            </p>
          </div>
          <div>
            <h3 className="qs-h3">Our promises</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {PROMISES.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        </div>
        <p className="qs-body mt-14">
          Students choose their age group at sign-up; we never ask for a birth date. If a student is under 13, nothing can be uploaded or opened until a parent or guardian approves the account. We keep a record of who approved it and when. If nobody does, the account is deleted after 30 days.
        </p>
        <p className="qs-body mt-6">
          PDF, Word and PowerPoint files are saved exactly as you send them. Quark can’t blur names inside them, so leave out anything private. Work you save without a check is not marked. If blurring is on, the AI in Montréal looks at a photo once to find the names.
        </p>
        <p className="qs-body mt-6">
          If you report a bug, we keep your message with your account so we can fix the problem. Hidden details such as location are removed from screenshots, but names in them are not blurred, so please cover anything private. The Quark team can open them. Screenshots are deleted after 90 days, and “Delete my data” removes the whole report.
        </p>
        <p className="qs-body mt-6">
          Results are made automatically and can be wrong. Teachers using Quark with their school’s systems can read{' '}
          <Link href="/schools" className="qs-link">how school connections are kept safe</Link>. Questions about cookies, your data or accessibility are answered in the{' '}
          <Link href="/faq" className="qs-link">FAQ</Link>, where you can also send us a message. The{' '}
          <Link href="/terms" className="qs-link">Terms of Use</Link> cover everything else.
        </p>
      </Section>

      <NextStep title="Try it without sending a photo." links={[['/faq#privacy', 'Privacy questions'], ['/families', 'For students and parents']]} />
    </>
  );
}
