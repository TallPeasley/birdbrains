import Link from 'next/link';
import { PageHead, pageMeta } from '@/components/site/Page';
import { CONTACT_EMAIL, TERMS, TERMS_VERSION } from '@/lib/terms';

export const metadata = pageMeta('/terms', 'Terms of Use', 'The agreement for using Quark: accounts, students under 13, what you upload, plans and payment.');

const UPDATED = new Date(`${TERMS_VERSION}T12:00:00Z`).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

const LINKS: Record<string, [href: string, label: string]> = {
  privacy: ['/privacy', 'Read the privacy page'],
  plans: ['/plans', 'See plans and prices'],
  contact: [`mailto:${CONTACT_EMAIL}`, 'Send an email'],
};

export default function TermsPage() {
  return (
    <>
      <PageHead title="Terms of Use" lede={`The agreement between you and Quark, in plain words. Last updated ${UPDATED}.`} />
      <div className="qs-section">
        <div className="qs-wrap">
          <ol className="qs-rows">
            {TERMS.map((s, i) => (
              <li key={s.id} id={s.id} className="grid scroll-mt-6 gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
                <h2 className="qs-h3">{i + 1}. {s.title}</h2>
                <div className="qs-body space-y-4">
                  {s.body.map((part, n) =>
                    typeof part === 'string' ? <p key={n}>{part}</p> : (
                      <ul key={n} className="list-disc space-y-2 pl-5">{part.map((line) => <li key={line}>{line}</li>)}</ul>
                    ),
                  )}
                  {LINKS[s.id] && <p><Link href={LINKS[s.id][0]} className="qs-link">{LINKS[s.id][1]}</Link></p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
