'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, School } from 'lucide-react';
import { ApiError, api } from '@/lib/api';
import { hadAccount } from '@/lib/attribution';
import { useSession } from '@/lib/session';
import { useRole } from '@/lib/roleContext';

const input = 'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm';
const fieldLabel = 'mb-1 block text-sm font-medium text-slate-700';

const EASE = 'cubic-bezier(.3,.85,.25,1)';

/**
 * The way into an account, on the dashboard door, the sign-up page and the home page when a backend is configured.
 * It starts as two buttons. Log in grows into the log-in form in place; Sign up goes to /signup, where `signUp` shows
 * the sign-up form. Grade and area are not asked here: the upload page asks before a student's first upload.
 */
export default function AccountCard({ signUp: signingUp = false }: { signUp?: boolean }) {
  const { ready, signedIn, profile, signIn, resetPassword, signInWithGoogle, signInWithMicrosoft, signUp, createProfile, signOut } = useSession();
  const { setRole } = useRole();
  const uid = useId();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Forgot password, inside the log-in form: asking for the email, then saying it was sent.
  const [reset, setReset] = useState<'off' | 'ask' | 'sent'>('off');
  // Read once: the buttons only show after the sign-in check, so the server's copy never uses it.
  const [known] = useState(() => typeof document !== 'undefined' && hadAccount());
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const logInButton = useRef<HTMLButtonElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setLocalRole] = useState<'student' | 'parent' | 'teacher'>('student');
  const [lmsMenu, setLmsMenu] = useState<'brightspace' | 'canvas' | null>(null);
  const [lmsUrl, setLmsUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // A browser that has had an account gets Log in as the filled button, any other gets Sign up.
  // /dashboard#log-in opens straight on the form.
  useEffect(() => {
    if (window.location.hash === '#log-in') setOpen(true);
  }, []);

  // Coming back from a school LMS sign-in that did not finish (/?ssoError=canvas).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const failed = params.get('ssoError');
    if (!failed) return;
    params.delete('ssoError');
    const rest = params.toString();
    window.history.replaceState({}, '', window.location.pathname + (rest ? `?${rest}` : ''));
    setOpen(true);
    setError(`Signing in with ${failed === 'brightspace' ? 'Brightspace' : failed === 'canvas' ? 'Canvas' : 'your school'} did not finish. Please try again.`);
  }, []);

  // Signed in with Firebase but no Quark profile yet (e.g. sign-up was interrupted).
  const needsProfile = signedIn && !profile;
  const showProfileFields = signingUp || needsProfile;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const go = (r: 'student' | 'parent' | 'teacher') => {
    if (r === 'teacher') {
      router.push('/teacher');
      return;
    }
    setRole(r, false);
    router.push(`/${r}`);
  };

  if (!ready) {
    return (
      <div className="card flex items-center gap-2 p-6 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking if you are logged in…
      </div>
    );
  }

  if (profile) {
    const roleLabel = profile.role === 'student' ? 'Student' : profile.role === 'teacher' ? 'Teacher' : 'Parent';
    return (
      <div className="card p-6">
        <p className="eyebrow">{roleLabel}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">Welcome back, {profile.name.split(' ')[0]}</h2>
        {profile.linkCode && (
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Parent link code: <span className="font-mono font-semibold text-slate-900">{profile.linkCode}</span>
            <span className="block text-xs text-slate-500">
              A parent enters this on their dashboard to follow your progress.
            </span>
          </p>
        )}
        <button
          onClick={() => go(profile.role)}
          className="mt-4 w-full btn btn-primary"
        >
          {profile.role === 'teacher' ? 'Open teacher hub' : 'Open my dashboard'} <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
        <button onClick={() => run(signOut)} className="btn btn-secondary mt-2 w-full">
          Log out
        </button>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const details = { role, name: name.trim() };
    void run(async () => {
      if (needsProfile) await createProfile(details);
      else if (signingUp) await signUp(email.trim(), password, details);
      else await signIn(email.trim(), password);
    });
  };

  /** Grow the Log in button into the form, or shrink the form back into it. */
  const morph = (opening: boolean, from: number) => {
    const b = box.current!.getBoundingClientRect();
    const r = logInButton.current!.getBoundingClientRect();
    const height = panel.current!.offsetHeight;
    const button = `inset(${r.top - b.top}px ${b.right - r.right}px ${height - (r.bottom - b.top)}px ${r.left - b.left}px round 8px)`;
    const timing: KeyframeAnimationOptions = { duration: opening ? 460 : 340, easing: EASE, direction: opening ? 'normal' : 'reverse', fill: 'both' };
    const small = opening ? from : logInButton.current!.offsetParent!.clientHeight;
    const runs = [
      box.current!.animate([{ height: `${small}px`, overflow: 'clip' }, { height: `${height}px`, overflow: 'clip' }], timing),
      panel.current!.animate([{ clipPath: button }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], timing),
      // The button's outline travels with the edge of the form, and its face clears to show the form.
      ink.current!.animate([
        { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px` },
        { left: '0px', top: '0px', width: `${b.width}px`, height: `${height}px` },
      ], timing),
      ink.current!.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { ...timing, easing: 'linear' }),
      ink.current!.firstElementChild!.animate([{ opacity: 1 }, { opacity: 1, offset: 0.1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { ...timing, easing: 'linear' }),
    ];
    return Promise.all(runs.map((a) => a.finished)).then(() => runs, () => runs);
  };
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const showLogIn = () => {
    const from = box.current!.offsetHeight;
    flushSync(() => setOpen(true));
    emailInput.current?.focus({ preventScroll: true });
    if (!calm()) void morph(true, from).then((runs) => runs.forEach((a) => a.cancel()));
  };
  const hideLogIn = async () => {
    const runs = calm() ? [] : await morph(false, 0);
    flushSync(() => { setOpen(false); setError(''); setLmsMenu(null); });
    runs.forEach((a) => a.cancel());
    logInButton.current?.focus({ preventScroll: true });
  };

  const showReset = (next: 'off' | 'ask') => {
    flushSync(() => { setReset(next); setError(''); });
    emailInput.current?.focus({ preventScroll: true });
  };
  const sendReset = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await resetPassword(email.trim());
      setReset('sent');
    });
  };

  const emailField = (
    <div>
      <label htmlFor={`${uid}-email`} className={fieldLabel}>Email</label>
      <input ref={emailInput} id={`${uid}-email`} type="email" required autoComplete="email" value={email}
        onChange={(e) => setEmail(e.target.value)} className={input} />
    </div>
  );
  const problem = error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>;

  const resetForm = (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">{reset === 'sent' ? 'Check your email' : 'Reset your password'}</h2>
        <button type="button" onClick={() => showReset('off')} className="btn-link text-sm">Back to log in</button>
      </div>
      <div role="status">
        {reset === 'sent' && (
          <p className="mt-3">
            If <strong className="break-words">{email.trim()}</strong> has a Quark password, a link to set a new one is on its way. Check your spam folder too.
          </p>
        )}
      </div>
      {reset === 'sent' ? (
        <>
          {problem && <div className="mt-3">{problem}</div>}
          <button type="button" onClick={() => showReset('ask')} className="btn btn-secondary mt-4 w-full">Send it again or change the email</button>
        </>
      ) : (
        <form className="mt-1 space-y-3" onSubmit={sendReset}>
          <p className="text-sm text-slate-500">We’ll email you a link to set a new one.</p>
          {emailField}
          {problem}
          <button disabled={busy} className="btn btn-primary w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Email me a link
          </button>
        </form>
      )}
      <p className="mt-4 text-sm text-slate-500">Joined with Google, Microsoft or your school? You don’t have a Quark password. Go back and use that button.</p>
    </>
  );

  const form = (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">
          {needsProfile ? 'Finish setting up' : signingUp ? 'Create your account' : 'Log in'}
        </h2>
        {!needsProfile && !signingUp && (
          <button type="button" onClick={() => void hideLogIn()} className="btn-link text-sm">Back</button>
        )}
      </div>
      {showProfileFields && (
        <p className="text-sm text-slate-500">
          {needsProfile ? 'Tell us who you are to finish.' : 'Students upload work. Parents and teachers follow along.'}
        </p>
      )}
      <form className="mt-4 space-y-3" onSubmit={submit}>
        {showProfileFields && (
          <>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="I am a">
              {(['student', 'parent', 'teacher'] as const).map((r) => (
                <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setLocalRole(r)}
                  className={`rounded-xl border py-2 text-xs font-semibold sm:text-sm ${
                    role === r ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600'
                  }`}>
                  {r === 'student' ? 'Student' : r === 'parent' ? 'Parent' : 'Teacher'}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor={`${uid}-name`} className={fieldLabel}>Your name</label>
              <input id={`${uid}-name`} required maxLength={80} autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)} className={input} />
            </div>
          </>
        )}
        {!needsProfile && (
          <>
            {emailField}
            <div>
              <label htmlFor={`${uid}-password`} className={fieldLabel}>Password</label>
              <input id={`${uid}-password`} type="password" required minLength={6} value={password}
                autoComplete={signingUp ? 'new-password' : 'current-password'}
                onChange={(e) => setPassword(e.target.value)} className={input} />
              {!signingUp && (
                <button type="button" onClick={() => showReset('ask')} className="btn-link mt-2 text-sm">Forgot password?</button>
              )}
            </div>
          </>
        )}
        {problem}
        <button disabled={busy}
          className="w-full btn btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {needsProfile ? 'Finish' : signingUp ? 'Sign up' : 'Log in'}
        </button>
      </form>
      {!needsProfile && (
        <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
          <p className="text-xs font-medium text-slate-500">Or {signingUp ? 'sign up' : 'log in'} with another account</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(signInWithGoogle)}
              className="btn btn-sm btn-secondary"
            >
              Google
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(signInWithMicrosoft)}
              className="btn btn-sm btn-secondary"
            >
              Microsoft
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['brightspace', 'canvas'] as const).map((p) => (
              <button
                key={p}
                type="button"
                disabled={busy}
                onClick={() => {
                  setLmsMenu(lmsMenu === p ? null : p);
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  lmsMenu === p ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <School className="h-3.5 w-3.5" aria-hidden />
                {p === 'brightspace' ? 'Brightspace' : 'Canvas'}
              </button>
            ))}
          </div>
          {lmsMenu && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <label htmlFor={`${uid}-lms`} className={fieldLabel}>
                Your school’s {lmsMenu === 'brightspace' ? 'Brightspace' : 'Canvas'} address
              </label>
              <input
                id={`${uid}-lms`}
                type="url"
                placeholder={lmsMenu === 'brightspace' ? 'https://school.brightspace.com' : 'https://school.instructure.com'}
                value={lmsUrl}
                onChange={(e) => setLmsUrl(e.target.value)}
                className={input}
              />
              <button
                type="button"
                disabled={busy || !lmsUrl.trim()}
                onClick={() =>
                  void run(async () => {
                    const name = lmsMenu === 'brightspace' ? 'Brightspace' : 'Canvas';
                    const { url } = await api.lmsSsoConnect(lmsMenu, lmsUrl.trim()).catch((e) => {
                      if (e instanceof ApiError && e.status === 409)
                        throw new Error(`Your school has not set up signing in to Quark with ${name} yet. Use another way to log in for now.`);
                      if (e instanceof ApiError && e.status === 422) throw new Error(e.detail);
                      throw new Error(`Could not reach ${name} sign-in. Please try again.`);
                    });
                    window.location.assign(url);
                  })
                }
                className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Continue to {lmsMenu === 'brightspace' ? 'Brightspace' : 'Canvas'}
              </button>
            </div>
          )}
        </div>
      )}
      {needsProfile ? (
        <button onClick={() => run(signOut)} className="mt-3 text-sm font-medium text-slate-500 hover:text-slate-800">
          Use a different account
        </button>
      ) : signingUp ? (
        <p className="mt-4">Already have an account? <Link href="/dashboard#log-in" className="qs-link">Log in</Link></p>
      ) : (
        <p className="mt-4">New to Quark? <Link href="/signup" className="qs-link">Sign up</Link></p>
      )}
    </>
  );

  if (showProfileFields) return <div className="card p-6">{form}</div>;
  return (
    <div className="card p-6">
      <div ref={box} className="qs-entry" data-open={open || undefined}>
        <div className="qs-entry__choice" inert={open}>
          <button ref={logInButton} type="button" onClick={showLogIn} className={`btn ${known ? 'btn-primary' : 'btn-secondary'}`}>Log in</button>
          <Link href="/signup" className={`btn ${known ? 'btn-secondary' : 'btn-primary'}`}>Sign up</Link>
        </div>
        {open && (
          <div ref={panel} className="qs-entry__form">
            {reset === 'off' ? form : resetForm}
            <span ref={ink} className="qs-entry__ink" data-known={known || undefined} aria-hidden="true"><span>Log in</span></span>
          </div>
        )}
      </div>
    </div>
  );
}
