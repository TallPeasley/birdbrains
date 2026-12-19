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
    captureArrival();
    setAsk(getConsent() === null);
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
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.35)]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <p className="min-w-0 flex-1 basis-72 text-sm leading-snug text-slate-700">
          May Quark keep a cookie that remembers which link or invite brought you here? No name or email, and nothing is
          shared with advertisers.{' '}
          <Link href="/faq#privacy" className="font-medium text-indigo-700 underline underline-offset-2">
            Details
          </Link>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => choose('granted')} className="btn btn-sm btn-primary min-h-[44px]">
            Allow
          </button>
          <button type="button" onClick={() => choose('denied')} className="btn btn-sm btn-secondary min-h-[44px]">
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
