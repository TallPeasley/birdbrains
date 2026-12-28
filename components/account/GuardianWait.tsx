'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { forgetAccount } from '@/lib/attribution';
import { useSession } from '@/lib/session';

/** What a student under 13 sees on every signed-in page until a parent or guardian approves the account. */
export default function GuardianWait() {
  const { profile, refreshProfile, signOut, getToken } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);

  // Coming back to this tab after a parent approved it somewhere else.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') refreshProfile().catch(() => {}); };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [refreshProfile]);

  const run = async (fn: () => Promise<void>, failed: string) => {
    setBusy(true);
    setNote('');
    try {
      await fn();
    } catch {
      setNote(failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <h1>Ask a parent or guardian</h1>
      <p className="mb-6 mt-2">Because you’re under 13, a parent or guardian needs to approve your account before you can use it.</p>
      <div className="card p-6">
        <p className="text-sm font-medium">Show them this code</p>
        <p className="mt-1 select-all break-all font-mono text-3xl font-bold tracking-wider">{profile?.linkCode}</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5">
          <li>They open quark.study on their own phone or computer.</li>
          <li>They sign up as a parent, with their own email.</li>
          <li>They type in your code and agree.</li>
        </ol>
        <button type="button" disabled={busy} className="btn btn-primary mt-6 w-full"
          onClick={() => void run(async () => { await refreshProfile(); setNote('Not approved yet. Ask your parent or guardian to enter the code.'); }, 'Could not check. Please try again.')}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} I’ve been approved
        </button>
        <p role="status" className="mt-3 empty:hidden">{note}</p>
      </div>
      <p className="mt-6">If nobody approves it, this account is deleted after 30 days.</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" disabled={busy} className="qs-link" onClick={() => void run(async () => { await signOut(); router.push('/'); }, 'Could not log out. Please try again.')}>Log out</button>
        {asking ? (
          <>
            <button type="button" disabled={busy} className="btn btn-secondary" onClick={() => void run(async () => {
              await api.deleteMe(await getToken());
              await signOut();
              forgetAccount();
              router.push('/');
            }, 'Could not delete the account. Please try again.')}>Yes, delete it</button>
            <button type="button" className="qs-link" onClick={() => setAsking(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="qs-link" onClick={() => setAsking(true)}>Delete this account</button>
        )}
      </div>
    </div>
  );
}
