import type { Metadata } from 'next';
import Link from 'next/link';
import FreeMonthStart from '@/components/site/FreeMonthStart';
import { NextStep, Row, Section, pageMeta } from '@/components/site/Page';
import { FEATURES, LIST_PRICES } from '@/lib/plans';

export const metadata: Metadata = {
  ...pageMeta('/free-month', 'A free month of Premium', 'Unlimited AI homework checks for 30 days. No card, and it ends on its own.'),
  // For people with a code from a post or a message, not for search results.
  robots: { index: false, follow: true },
};

/** The Premium features worth naming here, in the words of the Plans page. */
const SHOWN = ['deep_diagnosis', 'affect_telemetry', 'mastery_forecast', 'slides_upload', 'bulk_upload'];

export default function FreeMonthPage() {
  return (
    <>
      <section className="qs-pad border-b-2 border-[color:var(--ink)] py-10 sm:py-16" aria-labelledby="free-month-title">
        <div className="qs-wrap qs-split qs-split--top">
          <div>
            <h1 id="free-month-title" className="qs-h1">Premium, free for a month</h1>
            <p className="qs-lede mt-6">Send a photo of your homework and see the exact line where it went wrong, as many times as you like for 30 days. No card. It ends on its own.</p>
          </div>
          <FreeMonthStart />
        </div>
      </section>

      <Section id="what-you-get" title="What Premium adds" sub="Your binders, saving and practice worksheets are free on every account." split>
        <div className="qs-rows">
          <Row title="Unlimited AI homework checks">Free accounts get 10 a month.</Row>
          {FEATURES.filter((f) => SHOWN.includes(f.id)).map((f) => <Row key={f.id} title={f.name}>{f.description}</Row>)}
        </div>
      </Section>

      <Section id="how-it-ends" title="What happens after 30 days" split tint>
        <div className="qs-rows">
          <Row title="Nothing is charged">We never ask for a card, so there is nothing to cancel. Your account goes back to Free.</Row>
          <Row title="You keep your work">Every page, result and worksheet stays in your binders.</Row>
          <Row title="Checks go back to 10 a month">Checks you made earlier that month count toward the 10.</Row>
          <Row title="If you want to keep Premium">It is ${LIST_PRICES.premium} CAD a month, and you would have to sign up for it yourself on the <Link href="/plans" className="qs-link">Plans page</Link>.</Row>
        </div>
      </Section>

      <Section id="who-can" title="Who can use it" split>
        <div className="qs-rows">
          <Row title="Students of 13 or older">Make your own account. A parent can link to it later.</Row>
          <Row title="Children under 13">A parent or guardian signs up, starts the month, then adds the child. The parent’s Premium covers every child on the account.</Row>
          <Row title="One month per account">Each code works for a limited number of people. The <Link href="/terms#terms-plans" className="qs-link">Terms of Use</Link> have the details.</Row>
        </div>
        <p className="qs-body qs-soft mt-8">This offer is from Quark. Instagram, TikTok and YouTube do not run or sponsor it.</p>
      </Section>

      <NextStep title="See it work first." links={[['/demo', 'Demo dashboard'], ['/plans', 'Plans']]} />
    </>
  );
}
