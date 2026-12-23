'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import CaptureModal, { type CaptureProps } from '@/components/CaptureModal';
import GradeAreaPicker from '@/components/account/GradeAreaPicker';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';

/** The /upload page: when the work is checked, its diagnosis opens on the student or parent dashboard. */
export function UploadPageDoor() {
  const router = useRouter();
  const { profile } = useSession();
  const home = profile?.role === 'parent' ? '/parent?' : '/student?tab=results&';
  return <UploadDoor onDone={(g) => router.push(`${home}upload=${encodeURIComponent(g.gradingId)}`)} />;
}

/** The upload form. A student who has not given a grade and area is asked once, here: grading is pitched to them. */
export default function UploadDoor(props: CaptureProps) {
  const { live, profile, getToken, refreshProfile } = useSession();
  const [course, setCourse] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!live || profile?.role !== 'student' || profile.course) return <CaptureModal {...props} />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    setBusy(true);
    setError('');
    try {
      await api.updateProfile(await getToken(), profile.name, course);
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save that. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <h1>What grade are you in?</h1>
      <p className="mb-6 mt-2">Quark marks your work to that level. We only ask once, and you can change it in your account.</p>
      <form className="card space-y-4 p-6" onSubmit={save}>
        <GradeAreaPicker value={null} onChange={setCourse} />
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="btn btn-primary w-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Continue to upload
        </button>
      </form>
    </div>
  );
}
