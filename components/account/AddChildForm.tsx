'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import GradeAreaPicker from '@/components/account/GradeAreaPicker';
import { useSession } from '@/lib/session';

/**
 * A parent sets up a child who has no sign-in of their own, which is the only way in for under-13s.
 * The agreement wording is recorded by version: change CONSENT_VERSION in backend/birdbrains/api.py with it.
 */
export default function AddChildForm() {
  const { addChild } = useSession();
  const uid = useId();
  const [name, setName] = useState('');
  const [course, setCourse] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [round, setRound] = useState(0); // a fresh grade picker for the next child
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    setBusy(true);
    setError('');
    setAdded('');
    try {
      await addChild(name.trim(), course);
      setAdded(name.trim());
      setName('');
      setCourse(null);
      setAgreed(false);
      setRound((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add your child. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3 text-sm text-slate-600">
      <p>For a child under 13. They get no email, password or sign-in: you upload their work and see their results from your account.</p>
      <div>
        <label htmlFor={`${uid}-name`} className="mb-1 block font-medium text-slate-700">Child’s first name or nickname</label>
        <input id={`${uid}-name`} required maxLength={80} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <GradeAreaPicker key={round} value={course} onChange={setCourse} />
      <label className="flex items-start gap-2">
        <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
        <span>
          I am this child’s parent or guardian. I agree to the{' '}
          <Link href="/terms" target="_blank" className="font-semibold text-indigo-700 underline">Terms of Use</Link> and the{' '}
          <Link href="/privacy#policy" target="_blank" className="font-semibold text-indigo-700 underline">privacy policy</Link>{' '}
          for them, and to Quark storing and checking photos of their schoolwork.
        </span>
      </label>
      <button disabled={busy} className="btn btn-primary">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Add child
      </button>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-700">{error}</p>}
      {added && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">{added} is added.</p>}
    </form>
  );
}
