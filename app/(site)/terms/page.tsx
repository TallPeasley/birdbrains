import PolicyText from '@/components/site/PolicyText';
import { NextStep, PageHead, Section, pageMeta } from '@/components/site/Page';
import { TERMS, TERMS_VERSION } from '@/lib/terms';

export const metadata = pageMeta('/terms', 'Terms of Use', 'The agreement for using Quark: accounts, children under 13, what you upload, plans and payment.');

const UPDATED = new Date(`${TERMS_VERSION}T12:00:00Z`).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export default function TermsPage() {
  return (
    <>
      <PageHead title="Terms of Use" lede="What you agree to when you use Quark, and what we agree to, in plain words." />
      <Section id="terms-heading" title="The terms" sub={`Last updated ${UPDATED}.`} split>
        <PolicyText parts={TERMS} />
      </Section>
      <NextStep title="Have a look around first." links={[['/privacy', 'Privacy policy'], ['/plans', 'Plans']]} />
    </>
  );
}
