'use client';

import { useRef, useState } from 'react';
import { Camera, RefreshCw, Smartphone } from 'lucide-react';
import PhoneQrPanel from '@/components/PhoneQrPanel';
import { api } from '@/lib/api';
import { preparePhoto } from '@/lib/photoPrep';
import { useSession } from '@/lib/session';

/** Ways to correct a misread page: more photos of it, or (testing accounts) another run of the grader. */
export default function FixUpload({ submissionId, onChanged }: {
  submissionId: string;
  /** The upload was read again. Its result has a new id, unless the photos came from a phone. */
  onChanged: (gradingId?: string) => void;
}) {
  const { profile, getToken } = useSession();
  const [busy, setBusy] = useState<'adding' | 'checking' | null>(null);
  const [error, setError] = useState('');
  const [byPhone, setByPhone] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const run = async (kind: 'adding' | 'checking', unread: string, call: (token: string) => ReturnType<typeof api.regrade>) => {
    setBusy(kind);
    setError('');
    try {
      const out = await call(await getToken());
      if (out.grading) onChanged(out.grading.gradingId);
      else setError(unread);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t work. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const addPhotos = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (!picked.length) return;
    // HEIC becomes JPEG and oversized camera shots are shrunk, so the API can read them.
    void run('adding', 'The photos could not be read. Try a closer, flatter shot.', async (token) =>
      api.addPhotos(token, submissionId, await Promise.all(picked.map((f) => preparePhoto(f)))));
  };

  return (
    <section className="card space-y-4 p-5">
      <p className="max-w-2xl">
        Add another photo of the same page, or close-ups of single questions. Quark reads them all together and updates
        this result. It doesn’t use another upload.
      </p>
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" aria-label="Add photos of this page"
        onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Take a photo of this page"
        onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => camera.current?.click()} disabled={busy !== null} className="btn btn-primary hidden [@media(pointer:coarse)]:inline-flex">
          <Camera className="h-4 w-4" aria-hidden /> Take photo
        </button>
        <button type="button" onClick={() => picker.current?.click()} disabled={busy !== null} className="btn btn-secondary">
          <Camera className="h-4 w-4" aria-hidden /> {busy === 'adding' ? 'Reading all photos… (about a minute)' : 'Add photos of this page'}
        </button>
        <button type="button" onClick={() => setByPhone((v) => !v)} aria-expanded={byPhone} className="btn btn-secondary hidden [@media(pointer:fine)]:inline-flex">
          <Smartphone className="h-4 w-4" aria-hidden /> {byPhone ? 'Hide phone code' : 'Use my phone'}
        </button>
        {profile?.tester && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run('checking', 'The photo could not be read this time.', (token) => api.regrade(token, submissionId))}
            className="btn btn-secondary"
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> {busy === 'checking' ? 'Checking again… (about a minute)' : 'Check again (test account)'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-rose-700">{error}</p>}
      {byPhone && (
        <PhoneQrPanel
          compact
          request={{ kind: 'addPhotos', submissionId }}
          onUpdate={(s) => {
            if (s.state === 'PROCESSING') setBusy('adding');
            else if (s.state === 'DONE' || s.state === 'FAILED' || s.state === 'NEEDS_RETAKE') {
              setBusy(null);
              setByPhone(false);
              if (s.state === 'DONE') onChanged();
              else setError('The photos could not be read. Try a closer, flatter shot.');
            }
          }}
        />
      )}
    </section>
  );
}
