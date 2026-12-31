'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AccountCard from '@/components/AccountCard';
import { ApiError, api } from '@/lib/api';
import { FREE_MONTH_ERRORS, insideApp, longDate } from '@/lib/freeMonth';
import { useSession } from '@/lib/session';

/**
 * The sheet at the top of /free-month: check the code, sign up or log in right here, then start the month.
 * Someone who signs up or logs in on this page gets the month at once. Someone who was already signed in
 * presses a button first, because it could be a brother's or sister's account.
 */
export default function FreeMonthStart() {
  const { live, ready, signedIn, profile, startFreeMonth, signOut } = useSession();
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [offer, setOffer] = useState<'checking' | 'open' | 'ended' | 'unknown' | 'none' | 'offline'>('checking');
  const [app, setApp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);
  const cameSignedOut = useRef(false);
  const tried = useRef(false);

  const check = useCallback(async (value: string) => {
    setError('');
    setCode(value);
    if (!value) return setOffer('none');
    if (!live) return setOffer('open');
    setOffer('checking');
    try {
      setOffer((await api.offer(value)).status);
    } catch {
      setOffer('offline');
    }
  }, [live]);

  useEffect(() => {
    setApp(insideApp(navigator.userAgent));
    void check(new URLSearchParams(window.location.search).get('code')?.trim().slice(0, 40) ?? '');
  }, [check]);

  const start = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      await startFreeMonth(code);
      setStarted(true);
    } catch (e) {
      const detail = e instanceof ApiError ? e.detail : '';
      setError(FREE_MONTH_ERRORS[detail] ?? (e instanceof ApiError && e.status === 0 ? e.message : 'Your free month could not be started. Please try again.'));
    } finally {
      setBusy(false);
    }
  }, [code, startFreeMonth]);

  useEffect(() => {
    if (ready && !profile) cameSignedOut.current = true;
    if (profile && offer === 'open' && cameSignedOut.current && !tried.current) {
      tried.current = true;
      void start();
    }
  }, [ready, profile, offer, start]);

  const running = profile?.freeMonth?.active ? profile.freeMonth : null;
  return (
    <div className="qs-sheet qs-forms min-w-0">
      {running ? (
        <div role="status">
          <h2 className="qs-h3">{started ? 'Your free month has started' : 'Your free month is running'}</h2>
          <p className="mt-3">Premium is on until <strong>{longDate(running.endsAt)}</strong>. Nothing is charged when it ends.</p>
          <Link href={`/${profile!.role}`} className="qs-btn mt-6 w-full">
            {profile!.role === 'student' ? 'Check my homework' : profile!.role === 'parent' ? (profile!.childStudentIds.length ? 'Open my dashboard' : 'Add your child') : 'Open my dashboard'}
          </Link>
        </div>
      ) : offer === 'checking' || !ready ? (
        <p role="status">Checking your code…</p>
      ) : offer === 'offline' ? (
        <div role="alert">
          <p>We could not check your code. Check your connection and try again.</p>
          <button type="button" className="qs-btn mt-5" onClick={() => void check(code)}>Try again</button>
        </div>
      ) : offer !== 'open' ? (
        <form onSubmit={(e) => { e.preventDefault(); void check(typed.trim()); }}>
          <h2 className="qs-h3">{offer === 'ended' ? 'This code has run out' : 'Enter your code'}</h2>
          {offer !== 'none' && <p role="alert" className="mt-3">{offer === 'ended' ? FREE_MONTH_ERRORS.CODE_ENDED : FREE_MONTH_ERRORS.CODE_UNKNOWN}</p>}
          {offer === 'ended' && <p className="mt-3">You can still <Link href="/signup" className="qs-link">start on Free</Link>, with 10 AI homework checks a month and unlimited saving.</p>}
          <label htmlFor="free-month-code" className="mb-1 mt-5 block font-bold">{offer === 'none' ? 'Code from our post or message' : 'Try another code'}</label>
          <input id="free-month-code" required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={typed}
            onChange={(e) => setTyped(e.target.value)} className="w-full px-3 py-2 uppercase" />
          <button className="qs-btn mt-4 w-full">Use this code</button>
        </form>
      ) : profile ? (
        <div>
          <h2 className="qs-h3">Start your free month</h2>
          <p className="mt-3">You are logged in as <strong>{profile.name}</strong>. The month goes on this account.</p>
          {error && <p role="alert" className="mt-4 font-bold">{error}</p>}
          <button type="button" disabled={busy} onClick={() => void start()} className="qs-btn mt-5 w-full">{busy ? 'Starting…' : 'Start my free month'}</button>
          <button type="button" onClick={() => void signOut()} className="qs-link mt-4 py-2">Use a different account</button>
        </div>
      ) : (
        <>
          <p className="mb-5 border-b border-[color:var(--edge)] pb-4"><strong>Your code works.</strong> {signedIn ? 'Finish setting up and your month starts.' : 'Sign up or log in here and your month starts.'}</p>
          {app && !signedIn && (
            <p className="mb-5">You are in {app}’s own browser, where Google sign-in is blocked. Use your email here, or open this page in Safari or Chrome.</p>
          )}
          <AccountCard start="signup" />
        </>
      )}
    </div>
  );
}
