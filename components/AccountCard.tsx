'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, School } from 'lucide-react';
import { ApiError, api } from '@/lib/api';
import { hadAccount } from '@/lib/attribution';
import { insideApp } from '@/lib/freeMonth';
import { useSession } from '@/lib/session';
import { useRole } from '@/lib/roleContext';
import { BirthMonthFields, askedForParent, rememberParentNeeded, under13 } from '@/components/account/BirthMonth';

const input = 'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm';
const fieldLabel = 'mb-1 block text-sm font-medium text-slate-700';

const EASE = 'cubic-bezier(.3,.85,.25,1)';

/**
 * The way into an account, on the dashboard door, the sign-up page and the home page when a backend is configured.
 * It starts as two buttons. The one you press slides down to become the button of its form, and the fields fade in
 * above it. `signUp` (the /signup page) starts on the sign-up form and stays on it; `start` opens on a form but lets people swap. Grade and area are not asked here: the upload page asks before a student's first upload.
 */
export default function AccountCard({ signUp = false, start = null }: { signUp?: boolean; start?: 'login' | 'signup' | null }) {
  const { ready, signedIn, profile, signIn, resetPassword, signInWithGoogle, signInWithMicrosoft, signUp: createAccount, createProfile, signOut } = useSession();
  const { setRole } = useRole();
  const uid = useId();
  const router = useRouter();
  const [open, setOpen] = useState<'login' | 'signup' | null>(start);
  const signingUp = signUp || open === 'signup';
  // Forgot password, inside the log-in form: asking for the email, then saying it was sent.
  const [reset, setReset] = useState<'off' | 'ask' | 'sent'>('off');
  // Read once: the buttons only show after the sign-in check, so the server's copy never uses it.
  const [known] = useState(() => typeof document !== 'undefined' && hadAccount());
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const choice = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const moving = useRef<Animation[]>([]);
  const emailInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setLocalRole] = useState<'student' | 'parent' | 'teacher'>('student');
  const [birthMonth, setBirthMonth] = useState('');
  const [agreed, setAgreed] = useState(false);
  // Someone under 13 tried to sign up here: they get the parent message, even if they change the date.
  const [parentNeeded, setParentNeeded] = useState(false);
  const [lmsMenu, setLmsMenu] = useState<'brightspace' | 'canvas' | null>(null);
  const [lmsUrl, setLmsUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [app, setApp] = useState<string | null>(null);

  // A browser that has had an account gets Log in as the filled button, any other gets Sign up.
  // /dashboard#log-in opens straight on the form.
  useEffect(() => {
    if (window.location.hash === '#log-in') setOpen('login');
    setParentNeeded(askedForParent());
    setApp(insideApp(navigator.userAgent));
  }, []);

  // Coming back from a school LMS sign-in that did not finish (/?ssoError=canvas).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const failed = params.get('ssoError');
    if (!failed) return;
    params.delete('ssoError');
    const rest = params.toString();
    window.history.replaceState({}, '', window.location.pathname + (rest ? `?${rest}` : ''));
    setOpen('login');
    setError(`Signing in with ${failed === 'brightspace' ? 'Brightspace' : failed === 'canvas' ? 'Canvas' : 'your school'} did not finish. Please try again.`);
  }, []);

  // Signed in with Firebase but no Quark profile yet (e.g. sign-up was interrupted).
  const needsProfile = signedIn && !profile;
  const showProfileFields = signingUp || needsProfile;
  const parentNotice = showProfileFields && role === 'student' && parentNeeded;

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
    if (parentNotice) {
      setLocalRole('parent');
      setAgreed(false);
      setError('');
      return;
    }
    const details = { role, name: name.trim(), agreed, ...(role === 'student' ? { birthMonth } : {}) };
    void run(async () => {
      if (showProfileFields && role === 'student' && under13(birthMonth)) {
        rememberParentNeeded();
        setParentNeeded(true);
        // Signed in with Google, Microsoft or a school first: the API deletes that sign-in again.
        if (needsProfile) {
          await createProfile(details).catch((err) => {
            if (!(err instanceof ApiError && err.detail === 'PARENT_REQUIRED')) throw err;
          });
          setOpen('signup');
          await signOut();
        }
        return;
      }
      if (needsProfile) await createProfile(details);
      else if (signingUp) await createAccount(email.trim(), password, details);
      else await signIn(email.trim(), password);
    });
  };

  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const submitButton = () => panel.current!.querySelector<HTMLElement>('[data-submit]')!;
  const choiceButton = (which: 'login' | 'signup') => choice.current!.querySelector<HTMLElement>(`[data-choice=${which}]`)!;
  /** Where a button sits in the card and how it looks, so the stand-in can travel from one to another. */
  const look = (el: HTMLElement): Keyframe => {
    const b = box.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px`,
      backgroundColor: s.backgroundColor, color: s.color, borderColor: s.borderTopColor, borderRadius: s.borderTopLeftRadius, fontSize: s.fontSize,
    };
  };
  const stopMoving = () => { moving.current.forEach((a) => a.cancel()); moving.current = []; };
  const move = (el: Element, frames: Keyframe[], timing: KeyframeAnimationOptions) => {
    const a = el.animate(frames, { easing: EASE, fill: 'backwards', ...timing });
    moving.current.push(a);
    return a;
  };
  /** The card changes height; a stand-in button slides between the two places while the real ones stay hidden. */
  const glide = (from: Keyframe, to: HTMLElement, fromHeight: number, duration: number) => {
    ghost.current!.textContent = to.textContent;
    move(box.current!, [{ height: `${fromHeight}px`, overflow: 'clip' }, { height: `${box.current!.offsetHeight}px`, overflow: 'clip' }], { duration });
    const end = look(to);
    // The colours change at once, as a press. Spread over the whole slide, white to ink goes through a grey you can't read.
    const paint = ({ backgroundColor, color, borderColor }: Keyframe): Keyframe => ({ backgroundColor, color, borderColor });
    move(ghost.current!, [{ ...from, ...paint(end), opacity: 1 }, { ...end, opacity: 1 }], { duration });
    move(ghost.current!, [paint(from), paint(end)], { duration: 70 });
    move(to, [{ opacity: 0 }, { opacity: 0 }], { duration });
  };
  /** The parts of the form appear from the top down, after the button has gone past them. */
  const fadeIn = (wait: number) => {
    const parts = [...panel.current!.children].flatMap((el) => (el.tagName === 'FORM' ? [...el.children] : [el]));
    parts.filter((el) => !el.matches('[data-submit]')).forEach((el, i) =>
      move(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: wait + i * 30 }));
  };
  const focusForm = (which: 'login' | 'signup') => {
    if (which === 'login') emailInput.current?.focus({ preventScroll: true });
    else panel.current?.querySelector<HTMLElement>('form button')?.focus({ preventScroll: true });
  };

  const openForm = (which: 'login' | 'signup') => {
    stopMoving();
    const from = look(choiceButton(which));
    const height = box.current!.offsetHeight;
    flushSync(() => { setOpen(which); setError(''); });
    focusForm(which);
    if (calm()) return;
    glide(from, submitButton(), height, 440);
    fadeIn(215);
  };
  /** From one form to the other, by the link under it. */
  const swapForm = (which: 'login' | 'signup') => {
    stopMoving();
    const from = look(submitButton());
    const height = box.current!.offsetHeight;
    flushSync(() => { setOpen(which); setError(''); setLmsMenu(null); });
    focusForm(which);
    if (calm()) return;
    glide(from, submitButton(), height, 340);
    fadeIn(60);
  };
  const closeForm = () => {
    if (!open) return;
    stopMoving();
    const which = open;
    const from = look(submitButton());
    const height = box.current!.offsetHeight;
    flushSync(() => { setOpen(null); setError(''); setLmsMenu(null); });
    const button = choiceButton(which);
    button.focus({ preventScroll: true });
    if (calm()) return;
    glide(from, button, height, 340);
    move(choiceButton(which === 'login' ? 'signup' : 'login'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 160 });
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
        {!needsProfile && !signUp && (
          <button type="button" onClick={closeForm} className="btn-link text-sm">Back</button>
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
                <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => { setLocalRole(r); setAgreed(false); }}
                  className={`rounded-xl border py-2 text-xs font-semibold sm:text-sm ${
                    role === r ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600'
                  }`}>
                  {r === 'student' ? 'Student' : r === 'parent' ? 'Parent' : 'Teacher'}
                </button>
              ))}
            </div>
            {parentNotice ? (
              <div role="status" className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200">
                <p className="font-semibold text-slate-900">You need a parent or guardian to set up Quark with you.</p>
                <p>Ask them to make a parent account, then add you to it. You can use Quark together from there. We did not keep your name or birthday.</p>
              </div>
            ) : (
            <div>
              <label htmlFor={`${uid}-name`} className={fieldLabel}>Your name</label>
              <input id={`${uid}-name`} required maxLength={80} autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)} className={input} />
            </div>
            )}
            {role === 'student' && !parentNotice && <BirthMonthFields value={birthMonth} onChange={setBirthMonth} />}
            {role === 'parent' && <p className="text-sm text-slate-500">Is your child under 13? Make your own account here, then add them from your dashboard.</p>}
          </>
        )}
        {!needsProfile && !parentNotice && (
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
        {showProfileFields && !parentNotice && (
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 !min-h-0 w-4 shrink-0" />
            {/* New tabs, so a half-filled form is not lost. */}
            <span>
              {role !== 'student' && 'I am 18 or older. '}I agree to the{' '}
              <Link href="/terms" target="_blank" className="qs-link">Terms of Use</Link> and have read the{' '}
              <Link href="/privacy#policy" target="_blank" className="qs-link">privacy policy</Link>.
              {role === 'student' && ' If I am under 18, my parent or guardian agrees too.'}
            </span>
          </label>
        )}
        {problem}
        <button disabled={busy} data-submit
          className="w-full btn btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {parentNotice ? 'I’m a parent or guardian' : needsProfile ? 'Finish' : signingUp ? 'Sign up' : 'Log in'}
        </button>
      </form>
      {!needsProfile && !parentNotice && (
        <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
          <p className="text-xs font-medium text-slate-500">Or {signingUp ? 'sign up' : 'log in'} with another account</p>
          {app && <p className="text-sm text-slate-700">You are in {app}’s own browser, where Google sign-in is blocked. Use your email above, or open this page in Safari or Chrome.</p>}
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
        <p className="mt-4">Already have an account?{' '}
          {signUp
            ? <Link href="/dashboard#log-in" className="qs-link">Log in</Link>
            : <button type="button" onClick={() => swapForm('login')} className="qs-link">Log in</button>}
        </p>
      ) : (
        <p className="mt-4">New to Quark? <button type="button" onClick={() => swapForm('signup')} className="qs-link">Sign up</button></p>
      )}
    </>
  );

  if (signUp || needsProfile) return <div className="card p-6">{form}</div>;
  return (
    <div className="card p-6">
      <div ref={box} className="qs-entry">
        {open ? (
          <div ref={panel}>{reset === 'off' ? form : resetForm}</div>
        ) : (
          <div ref={choice} className="qs-entry__choice">
            <button type="button" data-choice="login" onClick={() => openForm('login')} className={`btn ${known ? 'btn-primary' : 'btn-secondary'}`}>Log in</button>
            {/* A real link, so it can be opened in a new tab; a plain click opens the form here. */}
            <Link href="/signup" data-choice="signup" className={`btn ${known ? 'btn-secondary' : 'btn-primary'}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                openForm('signup');
              }}>Sign up</Link>
          </div>
        )}
        <span ref={ghost} className="qs-entry__ghost" aria-hidden="true" />
      </div>
    </div>
  );
}
