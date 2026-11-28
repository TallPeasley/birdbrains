'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Loader2, MessageSquare, Star } from 'lucide-react';
import { api, IS_LIVE } from '@/lib/api';
import { useSession } from '@/lib/session';

const MAX = 4000;

/** The feedback form at /feedback (linked from the account page and the thank-you email). */
export default function FeedbackForm() {
  const { signedIn, profile, getToken } = useSession();
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [from, setFrom] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get('from');
    if (f) setFrom(f.slice(0, 40));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write a few words first.');
      return;
    }
    if (!IS_LIVE) {
      setSent(true); // demo site: nothing is sent
      return;
    }
    setBusy(true);
    setError('');
    try {
      const token = signedIn ? await getToken().catch(() => undefined) : undefined;
      await api.sendFeedback({ message: message.trim(), rating: rating ?? undefined, page: from }, token);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <div className="mb-4 flex justify-center">
          <Check className="h-8 w-8 text-emerald-600" aria-hidden />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Thank you</h1>
        <p className="mt-2 text-sm text-slate-600">
          {IS_LIVE ? 'We read every message.' : 'This is the demo site, so nothing was sent.'}
        </p>
        <Link href={profile ? '/account' : '/'} className="btn btn-secondary mt-6 inline-flex">
          {profile ? 'Back to your account' : 'Back to Quark'}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="card mx-auto max-w-xl space-y-5 p-6 sm:p-8">
      <div>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-slate-500" aria-hidden />
          <h1 className="text-xl font-semibold text-slate-900">Share feedback</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          What works, what doesn&apos;t, what you wish Quark did. It shapes what we build next.
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-slate-800">How is Quark working for you? (optional)</legend>
        <div className="mt-2 flex gap-1" role="radiogroup">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} out of 5`}
              onClick={() => setRating(rating === n ? null : n)}
              className="rounded-lg p-1 hover:bg-slate-100"
            >
              <Star
                className={`h-7 w-7 ${rating !== null && n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                aria-hidden
              />
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="feedback-message" className="text-sm font-medium text-slate-800">
          Your feedback
        </label>
        <textarea
          id="feedback-message"
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX))}
          rows={6}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          placeholder="Tell us anything."
        />
        <p className="mt-1 text-xs text-slate-500">
          {profile
            ? `Sent with your account (${profile.name}) so we can follow up.`
            : 'Sent without your name. Sign in first if you would like us to follow up.'}{' '}
          Please don&apos;t include a student&apos;s full name or other personal details.
        </p>
      </div>

      {error && (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn btn-primary inline-flex items-center gap-2">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Send feedback
      </button>
    </form>
  );
}
