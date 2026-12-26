'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { shortSubject } from '@/lib/binders';
import { parseCourse, uploadSubjects, type SubjectId } from '@/lib/curricula';
import { useSession } from '@/lib/session';
import type { Stage2GradingAndAffectOutput } from '@/types/birdBrains';

/** Which binder a checked page is in, and a way to move it. Every subject has its own mistakes, so a move checks it again. */
export default function ChangeSubject({ grading, onChanged }: {
  grading: Stage2GradingAndAffectOutput;
  onChanged: (gradingId: string) => void;
}) {
  const { getToken } = useSession();
  const now = parseCourse(grading.course)?.subject.id ?? 'math';
  const others = uploadSubjects(grading.course).filter((s) => s.id !== now);
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<SubjectId | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!others.length) return null;

  const move = async (subject: SubjectId) => {
    setBusy(true);
    setError('');
    try {
      const out = await api.changeSubject(await getToken(), grading.submissionId, subject);
      if (out.grading) onChanged(out.grading.gradingId);
      else setError(`Quark couldn’t read this page as ${shortSubject(subject)} work, so it stays in ${shortSubject(now)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t work. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="flex flex-wrap items-center gap-x-4">
        <span>Subject: <strong>{shortSubject(now)}</strong></span>
        {!open && <button type="button" className="qs-boardlink" onClick={() => setOpen(true)}>Change subject</button>}
      </p>
      {open && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (to) void move(to); }}>
          <label className="grid max-w-xs gap-1 font-semibold">This page is
            <select autoFocus className="w-full border border-slate-900 bg-white px-3 font-normal" style={{ minHeight: '2.75rem' }} value={to} disabled={busy} onChange={(e) => setTo(e.target.value as SubjectId)}>
              <option value="" disabled>Pick a subject</option>
              {others.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <p>Quark moves the page and checks it again for that subject. It doesn’t use another check.</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn btn-primary" disabled={busy || !to}>{busy ? 'Checking again… (about a minute)' : 'Move and check again'}</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setOpen(false); setError(''); }}>Cancel</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="qs-red font-semibold">{error}</p>}
    </div>
  );
}
