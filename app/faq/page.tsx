import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { ExploreGrid, InfoHero, InfoSection, pageMeta } from '@/components/info/InfoPage';
import CookieChoice from '@/components/info/CookieChoice';
import FeedbackForm from '@/components/info/FeedbackForm';
import Reveal from '@/components/home/Reveal';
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

export default function FaqPage() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      <InfoHero
        eyebrow="Questions and feedback"
        title="Ask us anything."
        lede="Plain answers about privacy, accessibility and how Quark works. If your question is not here, or something is hard to use, tell us at the bottom of the page."
      >
        <nav aria-label="Jump to" className="flex flex-wrap gap-2">
          {FAQ.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="btn btn-secondary">
              {g.title}
            </a>
          ))}
          <a href="#feedback" className="btn btn-primary">
            Send feedback <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </nav>
      </InfoHero>

      {FAQ.map((group, gi) => (
        <div key={group.id} id={group.id} className="scroll-mt-24">
          <InfoSection id={`${group.id}-heading`} n={gi + 1} title={group.title} sub={group.sub}>
            <div className="max-w-3xl divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {group.items.map((item) => (
                <details key={item.q} className="group px-5 py-1 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display font-bold tracking-display text-slate-900 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="space-y-3 pb-5 text-sm leading-relaxed text-slate-600">
                    {item.a.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                    {item.widget === 'cookie-choice' && <CookieChoice />}
                    {item.link && (
                      <p>
                        <Link href={item.link.href} className="btn-link">
                          {item.link.label}
                        </Link>
                      </p>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </InfoSection>
        </div>
      ))}

      <div id="feedback" className="scroll-mt-24">
        <InfoSection
          id="feedback-heading"
          n={FAQ.length + 1}
          title="Send feedback"
          sub="Questions, privacy requests, accessibility problems, wrong results or ideas."
        >
          <Reveal className="max-w-3xl">
            <FeedbackForm />
          </Reveal>
        </InfoSection>
      </div>

      <ExploreGrid current="/faq" title="Keep exploring" />
    </div>
  );
}
