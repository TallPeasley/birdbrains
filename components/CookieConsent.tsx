'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { captureArrival, getConsent, setConsent } from '@/lib/attribution';

/**
 * Records where this visit came from (lib/attribution.ts) and asks once whether Quark
 * may keep that in a cookie. Declining keeps only the small quark_consent cookie that
 * remembers the answer, so we do not ask again. Sign-in and the consent choice itself
 * need no permission; only the attribution cookies do.
 */
export default function CookieConsent() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    // A one-second stop on the way back from Google, not an arrival.
    if (window.location.pathname.startsWith('/classroom/callback')) return;
    captureArrival();
    if (getConsent() !== null) return;
    // On a phone or a short laptop screen the question would cover the main button at the top of the home page, so it waits for the first scroll.
    // Nothing is kept until it is answered, so waiting is safe.
    if (window.location.pathname !== '/' || (window.innerWidth >= 768 && window.innerHeight >= 900)) {
      setAsk(true);
      return;
    }
    const onScroll = () => {
      if (window.scrollY < 120) return;
      window.removeEventListener('scroll', onScroll);
      setAsk(true);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!ask) return null;
  const choose = (c: 'granted' | 'denied') => {
    setConsent(c);
    setAsk(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie choice"
      className="qs-cookie no-print"
    >
      <div className="qs-wrap qs-cookie__in">
        <p>
          May Quark keep a cookie that remembers which link or invite brought you here? No name or email, and nothing is
          shared with advertisers.{' '}
          <Link href="/faq#privacy" className="qs-link">
            Details
          </Link>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => choose('granted')} className="qs-btn">
            Allow
          </button>
          <button type="button" onClick={() => choose('denied')} className="qs-btn qs-btn--line">
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
