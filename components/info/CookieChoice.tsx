'use client';

import { useEffect, useState } from 'react';
import { CONSENT_EVENT, getConsent, setConsent, type Consent } from '@/lib/attribution';

/** Shows the visitor's cookie choice and lets them change it (same cookies as CookieConsent). */
export default function CookieChoice() {
  const [choice, setChoice] = useState<Consent | 'loading'>('loading');

  useEffect(() => {
    const read = () => setChoice(getConsent());
    read();
    window.addEventListener(CONSENT_EVENT, read);
    return () => window.removeEventListener(CONSENT_EVENT, read);
  }, []);

  const label =
    choice === 'granted'
      ? 'You allowed the visit cookie.'
      : choice === 'denied'
        ? 'You chose “No thanks”. No visit cookies are kept, only one small cookie that remembers this choice.'
        : choice === null
          ? 'You have not chosen yet.'
          : 'Checking your choice…';

  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-700" aria-live="polite">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          aria-pressed={choice === 'granted'}
          disabled={choice === 'loading'}
          onClick={() => setConsent('granted')}
        >
          Allow
        </button>
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          aria-pressed={choice === 'denied'}
          disabled={choice === 'loading'}
          onClick={() => setConsent('denied')}
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
