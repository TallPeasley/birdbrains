'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, IS_LIVE } from '@/lib/api';

const LINKS: [href: string, label: string, about: string][] = [
  ['/demo', 'Open the sample binders', 'Look around without an account'],
  ['/how-it-works', 'See how it works', 'Find the mistake in a sample page'],
  ['/families', 'For students and parents', 'What each of you sees'],
  ['/schools', 'For teachers', 'Class overview and reports'],
  ['/plans', 'Plans and prices', 'Free, Premium and Max'],
  ['/faq', 'Questions', 'Privacy, ages and how checks work'],
];

/**
 * The page our Instagram, TikTok and YouTube profiles link to (quark.study/links/ig, /tt, /yt). Those addresses carry
 * a free-month code. While the code works, the first button starts the month; once it runs out, it makes a free account.
 */
export default function BioLinks() {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get('code')?.trim().slice(0, 40) ?? '';
    setCode(given);
    if (!given || !IS_LIVE) return;
    // If the check itself fails, keep the offer: the next page checks the code again.
    api.offer(given).then(({ status }) => status !== 'open' && setCode('')).catch(() => undefined);
  }, []);

  return (
    <section className="qs-pad py-10 sm:py-16" aria-labelledby="links-title">
      <div className="qs-wrap">
        <div className="mx-auto max-w-[34rem]">
          <h1 id="links-title" className="qs-h2">Find the line where your homework went wrong</h1>
          <p className="qs-lede mt-5">Send Quark a photo. It checks every step and files the page in your binder.</p>
          <div className={`mt-8 grid gap-3 ${code === null ? 'invisible' : ''}`}>
            {code ? (
              <>
                <Link href={`/free-month?code=${encodeURIComponent(code)}`} className="qs-btn">Get Premium free for a month</Link>
                <p className="qs-clear mb-2">No card. After 30 days your account goes back to Free.</p>
                <Link href="/signup" className="qs-btn qs-btn--line [&:not(:hover)]:!bg-white">Make a free account</Link>
              </>
            ) : (
              <>
                <Link href="/signup" className="qs-btn">Make a free account</Link>
                <p className="qs-clear">10 AI homework checks a month, and unlimited saving.</p>
              </>
            )}
          </div>
          <nav aria-label="More about Quark" className="qs-sheet mt-10">
            <ul className="qs-rows !border-t-0">
              {LINKS.map(([href, label, about]) => (
                <li key={href} className="!py-0 last:!border-b-0">
                  <Link href={href} className="group block py-4">
                    <span className="qs-h3 block !font-extrabold underline-offset-4 group-hover:underline">{label}</span>
                    <span className="qs-soft mt-1 block">{about}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
