'use client';

import Link from 'next/link';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { CheckCircle2, ImagePlus, Send, X } from 'lucide-react';
import { api, ApiError, IS_LIVE } from '@/lib/api';
import { FEEDBACK_URL } from '@/lib/feedback';
import { useSession } from '@/lib/session';

/** Same list as BUG_CATEGORIES in backend/birdbrains/api.py. */
const CATEGORIES: [id: string, label: string][] = [
  ['payment', 'Payment or plan'],
  ['upload', 'Uploading photos'],
  ['grading', 'A result looks wrong'],
  ['account', 'Signing in or my account'],
  ['site', 'A page looks or works wrong'],
  ['other', 'Something else'],
];
const MAX_SHOTS = 4;
const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface Shot {
  file: File;
  url: string;
}

/** "Report a bug": what went wrong, where, and up to four screenshots. */
export default function BugReport() {
  const id = useId();
  const { ready, profile, getToken } = useSession();
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [page, setPage] = useState('');
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    // Opened from another page: fill in where they were.
    const from = new URLSearchParams(window.location.search).get('from');
    if (from && from.startsWith('/')) setPage(from.slice(0, 300));
  }, []);
  useEffect(() => () => shots.forEach((s) => URL.revokeObjectURL(s.url)), [shots]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const next = [...shots];
    for (const file of Array.from(list)) {
      if (next.length >= MAX_SHOTS) {
        setError(`Up to ${MAX_SHOTS} screenshots.`);
        break;
      }
      if (!TYPES.includes(file.type)) {
        setError(`${file.name} isn't a JPEG, PNG or WebP image.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`${file.name} is over 8 MB.`);
        continue;
      }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setShots(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!category) return setError('Pick what the problem is about.');
    if (!message.trim()) {
      document.getElementById(`${id}-message`)?.focus();
      return setError('Tell us what happened.');
    }
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.set('category', category);
      form.set('message', message.trim());
      form.set('page', page.trim());
      shots.forEach((s) => form.append('files', s.file));
      const res = await api.reportBug(await getToken(), form);
      setSent(res.reportId);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not send the report. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setSent(null);
    setCategory('');
    setMessage('');
    setPage('');
    setShots([]);
  };

  const header = (
    <header className="space-y-2">
      <h1>Report a bug</h1>
      <p className="max-w-2xl text-base text-slate-600">
        Tell us what went wrong and add screenshots if you can. We read every report.
      </p>
    </header>
  );

  if (IS_LIVE && ready && !profile) {
    const email = FEEDBACK_URL.startsWith('mailto:') ? decodeURIComponent(FEEDBACK_URL.slice(7).split('?')[0]) : '';
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {header}
        <div className="card space-y-3 p-6 text-base">
          <p>Log in to send a report with screenshots.</p>
          <p className="text-slate-600">
            Can’t log in? That’s a bug too: {email ? <>write to <a className="btn-link" href={`mailto:${email}?subject=Quark%20bug`}>{email}</a></> : <a className="btn-link" href={FEEDBACK_URL}>send us feedback</a>}.
          </p>
          <Link href="/dashboard" className="btn btn-primary">Log in</Link>
        </div>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {header}
        <div className="card space-y-3 p-6" role="status">
          <p className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden /> Thanks, we got it.
          </p>
          <p className="text-base text-slate-600">
            Report <span className="font-mono">{sent}</span>. If we need more details, we’ll email the address on your account.
          </p>
          <button type="button" onClick={reset} className="btn btn-secondary">Report something else</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {header}
      <form onSubmit={submit} noValidate className="card space-y-6 p-6">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900">What is it about?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map(([value, label]) => (
              <label
                key={value}
                className={`inline-flex min-h-[2.5rem] cursor-pointer items-center rounded-lg border px-3 text-sm font-semibold transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600 ${
                  category === value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900'
                }`}
              >
                <input type="radio" name="bug-category" value={value} checked={category === value} onChange={() => { setCategory(value); setError(''); }} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {category === 'payment' && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
              Screenshots of the checkout, a receipt or a bank line help. Cover any full card or account numbers first: we never need them,
              and Quark never sees your card number.
            </p>
          )}
        </fieldset>

        <div>
          <label htmlFor={`${id}-message`} className="block text-sm font-semibold text-slate-900">
            What happened? <span className="font-normal text-slate-500">(required)</span>
          </label>
          <p className="text-sm text-slate-500">What you did, what you expected, and what you saw instead.</p>
          <textarea
            id={`${id}-message`}
            rows={6}
            maxLength={4000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor={`${id}-page`} className="block text-sm font-semibold text-slate-900">
            Which page? <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id={`${id}-page`}
            type="text"
            maxLength={300}
            value={page}
            onChange={(e) => setPage(e.target.value)}
            placeholder="For example: Plans, or the upload screen"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:max-w-md"
          />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">
            Screenshots or photos <span className="font-normal text-slate-500">(optional, up to {MAX_SHOTS}, 8 MB each)</span>
          </p>
          <ul className="mt-2 flex flex-wrap gap-3">
            {shots.map((s, i) => (
              <li key={s.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.url} alt={`Screenshot ${i + 1}: ${s.file.name}`} className="h-24 w-24 rounded-lg object-cover ring-1 ring-slate-300" />
                <button
                  type="button"
                  onClick={() => setShots(shots.filter((x) => x !== s))}
                  aria-label={`Remove ${s.file.name}`}
                  className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-white"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
            {shots.length < MAX_SHOTS && (
              <li>
                <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-slate-300 bg-white text-slate-600 hover:border-slate-900 focus-within:outline focus-within:outline-2 focus-within:outline-indigo-600">
                  <span className="grid place-items-center gap-1 text-xs font-semibold">
                    <ImagePlus className="h-6 w-6" aria-hidden /> Add
                  </span>
                  <input
                    type="file"
                    accept={TYPES.join(',')}
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      add(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </li>
            )}
          </ul>
          <p className="mt-2 text-sm text-slate-500">
            We remove hidden photo data (like location) and delete screenshots after 90 days. Please leave out other people’s names.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || !IS_LIVE} className="btn btn-primary">
          <Send className="h-4 w-4" aria-hidden /> {busy ? 'Sending…' : 'Send report'}
        </button>
        {!IS_LIVE && <p className="text-sm text-slate-500">Sample site: reports are sent only from quark.study.</p>}
      </form>
    </div>
  );
}
