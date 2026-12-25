'use client';

import { useEffect, useState } from 'react';
import { MathText } from '@/components/MathText';
import { Ring } from '@/components/site/Hand';
import { KeepSelect } from '@/components/student/SavedPage';
import { api, API_URL, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { subjectFamily } from '@/lib/subjectWords';
import type { Stage2GradingAndAffectOutput } from '@/types/birdBrains';

const MAX_LINES = 7;
const DELETED = 'This photo is no longer stored. This is what Quark read.';

/** The question to show from the page: the first one with a mistake, else the first. */
function pageLines(g: Stage2GradingAndAffectOutput) {
  const questions = g.questionAnalyses ?? [];
  const q = questions.find((x) => x.stepDiagnostics.some((s) => !s.isCorrect)) ?? questions[0];
  const steps = q?.stepDiagnostics.length ? q.stepDiagnostics : g.stepDiagnostics;
  const wrong = steps.findIndex((s) => !s.isCorrect);
  const from = Math.max(0, Math.min(wrong - 3, steps.length - MAX_LINES));
  return { label: questions.length > 1 ? q?.questionNumber : undefined, lines: steps.slice(from, from + MAX_LINES), wrong: wrong - from };
}

/**
 * The page that was uploaded. The photo is fetched with the signed-in token. When there is none (sample data,
 * or the photo was deleted) the lines Quark read are written out instead, with the first mistake ringed.
 */
export default function SheetPhoto({ grading, draw = false }: { grading: Stage2GradingAndAffectOutput; draw?: boolean }) {
  const { live, getToken } = useSession();
  const { submissionId } = grading;
  const [photos, setPhotos] = useState<{ urls: string[]; note: string; canKeep?: boolean; deleteOn?: string | null } | null>(live ? null : { urls: [], note: 'Sample page' });
  const [at, setAt] = useState(0);
  const [deleting, setDeleting] = useState<'ask' | 'busy' | 'failed' | null>(null);
  const [keeping, setKeeping] = useState<'busy' | 'failed' | null>(null);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    const made: string[] = [];
    setPhotos(null);
    setAt(0);
    setDeleting(null);
    (async () => {
      const token = await getToken();
      const sub = await api.getSubmission(token, submissionId);
      for (const path of sub.fileUrls ?? []) {
        const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new ApiError(res.status, 'PHOTO');
        if (cancelled) return;
        made.push(URL.createObjectURL(await res.blob()));
      }
      if (!cancelled) setPhotos({ urls: made, note: made.length ? '' : DELETED, canKeep: sub.canKeep, deleteOn: sub.deleteOn });
    })().catch((err: unknown) => {
      if (cancelled) return;
      const expired = err instanceof ApiError && err.status === 410;
      setPhotos({
        urls: [],
        note: expired ? DELETED : 'The photo could not be loaded. This is what Quark read.',
      });
    });
    return () => {
      cancelled = true;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [live, getToken, submissionId]);

  if (!photos) return <div className="qs-page qs-pad" role="status"><span className="qs-clear">Loading your page…</span></div>;

  const remove = async () => {
    setDeleting('busy');
    try {
      await api.deletePhotos(await getToken(), submissionId);
      setPhotos({ urls: [], note: DELETED });
    } catch {
      setDeleting('failed');
    }
  };

  if (photos.urls.length) {
    return (
      <figure className="qs-page">
        <a href={photos.urls[at]} target="_blank" rel="noreferrer" title="Open the photo full size">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos.urls[at]} alt={`Your uploaded page${photos.urls.length > 1 ? ` ${at + 1}` : ''}`} />
        </a>
        {photos.urls.length > 1 && (
          <figcaption className="flex flex-wrap gap-2 p-2">
            {photos.urls.map((u, i) => (
              <button key={u} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="btn btn-sm btn-secondary">
                Page {i + 1}
              </button>
            ))}
          </figcaption>
        )}
        {photos.canKeep && (
          <figcaption className="qs-page__keep">
            <KeepSelect deleteOn={photos.deleteOn} disabled={keeping === 'busy'} onKeep={async (days) => {
              setKeeping('busy');
              try {
                const { deleteOn } = await api.keepPhotos(await getToken(), submissionId, days);
                setPhotos((p) => p && { ...p, deleteOn });
                setKeeping(null);
              } catch {
                setKeeping('failed');
              }
            }} />
            {keeping === 'failed' && <span role="alert">That didn’t change. Please try again.</span>}
          </figcaption>
        )}
        <figcaption className="flex flex-wrap items-center gap-x-4 p-2">
          {!deleting ? <button type="button" className="qs-boardlink" onClick={() => setDeleting('ask')}>Delete photo</button> : (
            <>
              <span role="status">{deleting === 'failed' ? 'That didn’t work. Try again?' : 'Delete the photo for good? The result stays.'}</span>
              <button type="button" className="qs-boardlink" disabled={deleting === 'busy'} onClick={() => void remove()}>Delete it</button>
              <button type="button" className="qs-boardlink" onClick={() => setDeleting(null)}>Keep it</button>
            </>
          )}
        </figcaption>
      </figure>
    );
  }

  const { label, lines, wrong } = pageLines(grading);
  const math = subjectFamily(grading.subject) === 'math';
  return (
    <figure className="qs-page qs-pad">
      <div className="qs-page__lines">
        {label && <p className="qs-clear font-bold">Question {label}</p>}
        {lines.map((s, i) => {
          const text = <MathText mode={math ? 'math' : undefined} text={s.studentInput} />;
          return (
            <p key={i} className="qs-clear">
              {i === wrong ? <Ring draw={draw}><span className="sr-only">Mistake: </span>{text}</Ring> : text}
            </p>
          );
        })}
      </div>
      {photos.note && <figcaption>{photos.note}</figcaption>}
    </figure>
  );
}
