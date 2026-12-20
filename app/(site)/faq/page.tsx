import Link from 'next/link';
import CookieChoice from '@/components/info/CookieChoice';
import FeedbackForm from '@/components/info/FeedbackForm';
import { NextStep, PageHead, Section, pageMeta } from '@/components/site/Page';
import { FAQ } from '@/lib/faq';

export const metadata = pageMeta(
  '/faq',
  'Questions and feedback',
  'Answers about privacy, cookies, accessibility, plans and results on Quark, and a way to send us feedback.',
);

/** FAQPage structured data, built from the same text as the page. */
const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.flatMap((g) =>
    g.items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a.join(' ') } })),
  ),
};

const JUMPS: [id: string, label: string][] = [...FAQ.map((g) => [g.id, g.title] as [string, string]), ['feedback', 'Send feedback']];

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      <PageHead
        title="Ask us anything."
        lede="Plain answers about privacy, accessibility and how Quark works. If your question is not here, or something is hard to use, tell us at the bottom of the page."
      />

      <div>
        {/* Stays in reach while you read; the groups' scroll margin leaves room for it. */}
        <nav aria-label="Jump to" className="z-20 border-b-2 border-[color:var(--ink)] bg-white sm:sticky sm:top-0">
          <ul className="qs-wrap grid grid-cols-2 gap-x-8 py-1 sm:flex">
            {JUMPS.map(([id, label]) => (
              <li key={id}><a href={`#${id}`} className="qs-link flex min-h-[2.75rem] items-center">{label}</a></li>
            ))}
          </ul>
        </nav>

        {FAQ.map((group, gi) => (
          <div key={group.id} id={group.id} className="sm:scroll-mt-[53px]">
            <Section id={`${group.id}-heading`} title={group.title} sub={group.sub} split tint={gi % 2 === 1}>
              <div className="qs-rows">
                {group.items.map((item) => (
                  <details key={item.q} className="qs-fold [&>summary]:scroll-mt-20">
                    <summary>{item.q}</summary>
                    <div className="space-y-3">
                      {item.a.map((p) => <p key={p}>{p}</p>)}
                      {item.widget === 'cookie-choice' && <div className="qs-forms [&_.flex-wrap]:shrink-0 [&_.flex-wrap]:sm:flex-nowrap [&_.rounded-xl]:rounded-none [&_.rounded-xl]:border-0"><CookieChoice /></div>}
                      {item.link && <p><Link href={item.link.href} className="qs-link inline-block py-2">{item.link.label}</Link></p>}
                    </div>
                  </details>
                ))}
              </div>
            </Section>
          </div>
        ))}

        <div id="feedback" className="sm:scroll-mt-[53px]">
          <Section id="feedback-heading" title="Send feedback" sub="Questions, privacy requests, accessibility problems, wrong results or ideas." split tint>
            <div className="qs-forms qs-sheet"><FeedbackForm /></div>
          </Section>
        </div>
      </div>

      <NextStep title="Rather see it than read about it?" links={[['/plans', 'Compare plans'], ['/privacy', 'What happens to a photo']]} />
    </>
  );
}
