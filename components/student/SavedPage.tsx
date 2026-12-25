'use client';

import { useEffect, useState } from 'react';
import { formatWhen } from '@/components/student/Diagnosis';
import { api } from '@/lib/api';
import { savedSubject, shortSubject, type Binder } from '@/lib/binders';
import type { SubjectId } from '@/lib/curricula';
import { inDays, KEEP, longDay, type KeepDays } from '@/lib/keep';
import { useSession } from '@/lib/session';
import type { ApiSavedWork } from '@/types/birdBrains';

interface Opened { file: File; url: string }

/** Work that was saved without a check: look at it, rename it, move it, have it checked, or delete it. */
export default function SavedPage({ saved, binders, onChanged, onDeleted, onCheck }: {
  saved: ApiSavedWork;
  binders: Binder[];
  onChanged: (next: ApiSavedWork) => void;
  onDeleted: () => void;
  /** Send its photos to be checked. */
  onCheck: (files: File[], subject: SubjectId) => void;
}) {
  const { live, getToken } = useSession();
  const { savedId } = saved;
  const count = saved.files.length;
  const [opened, setOpened] = useState<Opened[] | null>(null);
  const [error, setError] = useState('');
  const [title, setTitle] = useState(saved.title);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const subject = savedSubject(saved);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    const made: Opened[] = [];
    (async () => {
      const token = await getToken();
      for (let i = 0; i < count; i++) {
        const blob = await api.savedFile(token, savedId, i);
        if (cancelled) return;
        const { name, mimeType } = saved.files[i];
        const file = new File([blob], name, { type: mimeType });
        made.push({ file, url: URL.createObjectURL(file) });
      }
      setOpened(made);
    })().catch(() => {
      if (!cancelled) setError('These files could not be opened. Check your connection and try again.');
    });
    return () => {
      cancelled = true;
      made.forEach((m) => URL.revokeObjectURL(m.url));
    };
    // The files never change once saved; renaming or moving must not fetch them again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, getToken, savedId, count]);

  const run = async (call: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await call();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t work. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const update = (body: { title?: string; subject?: SubjectId; keepDays?: KeepDays }) => run(async () => {
    if (live) onChanged(await api.updateSaved(await getToken(), savedId, body));
    else onChanged({ ...saved, title: body.title ?? saved.title, course: body.subject ? saved.course.replace(/[^.]+$/, body.subject) : saved.course, deleteOn: body.keepDays === undefined ? saved.deleteOn : inDays(body.keepDays) });
  });

  const photos = opened?.filter((o) => o.file.type.startsWith('image/')) ?? [];
  const canCheck = live && photos.length > 0 && photos.length === count && count <= 6;

  return (
    <article className="qs-saved">
      <header>
        <p>Saved {formatWhen(saved.savedAt)}. Not checked.{saved.deleteOn && ` Deleted on ${longDay(saved.deleteOn)}.`}</p>
        <h2>{saved.title}</h2>
      </header>
      {canCheck && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="btn btn-primary" onClick={() => onCheck(photos.map((p) => p.file), subject)}>Check this work</button>
          <span>Uses one AI check. This page stays saved here.</span>
        </p>
      )}
      {!live ? (
        <ul>{saved.files.map((f) => <li key={f.name}>{f.name}</li>)}<li className="text-slate-600">Sample data has no file to open.</li></ul>
      ) : !opened ? (
        !error && <p role="status">Opening your files…</p>
      ) : (
        <div className="qs-saved__files">
          {opened.map(({ file, url }, i) => file.type.startsWith('image/') ? (
            <figure key={url}>
              <a href={url} target="_blank" rel="noreferrer" title="Open full size">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`${saved.title}, page ${i + 1}`} />
              </a>
              <a className="qs-boardlink" href={url} download={file.name} aria-label={`Download ${file.name}`}>Download</a>
            </figure>
          ) : (
            <p key={url}>
              <strong className="min-w-0 flex-1 truncate">{file.name}</strong>
              {file.type === 'application/pdf' && <a className="qs-boardlink" href={url} target="_blank" rel="noreferrer">Open</a>}
              <a className="qs-boardlink" href={url} download={file.name}>Download</a>
            </p>
          ))}
        </div>
      )}
      {error && <p role="alert" className="qs-red font-semibold">{error}</p>}
      <div className="qs-saved__tools">
        <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); void update({ title: title.trim() }); }}>
          <label className="grid min-w-0 flex-1 gap-1 font-semibold">Name
            <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-secondary" disabled={busy || !title.trim() || title.trim() === saved.title}>Rename</button>
        </form>
        <label className="grid gap-1 font-semibold">Binder
          <select value={subject} disabled={busy} onChange={(e) => void update({ subject: e.target.value as SubjectId })}>
            {[...new Set([subject, ...binders.map((b) => b.subject)])].map((id) => <option key={id} value={id}>{shortSubject(id)}</option>)}
          </select>
        </label>
        <KeepSelect deleteOn={saved.deleteOn} disabled={busy} onKeep={(keepDays) => void update({ keepDays })} />
      </div>
      {deleting ? (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <strong>Delete this for good? It can’t be brought back.</strong>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(async () => {
            if (live) await api.deleteSaved(await getToken(), savedId);
            onDeleted();
          })}>Delete it</button>
          <button type="button" className="btn btn-secondary" onClick={() => setDeleting(false)}>Keep it</button>
        </p>
      ) : <button type="button" className="qs-boardlink self-start" onClick={() => setDeleting(true)}>Delete this</button>}
    </article>
  );
}

/** How long a file is kept. A date already chosen is its own option, so opening the page never moves it. */
export function KeepSelect({ deleteOn, disabled, onKeep }: { deleteOn?: string | null; disabled?: boolean; onKeep: (days: KeepDays) => void }) {
  return (
    <label className="grid gap-1 font-semibold">Keep it for
      <select value={deleteOn ? 'date' : 0} disabled={disabled} onChange={(e) => onKeep(Number(e.target.value) as KeepDays)}>
        {deleteOn && <option value="date">Until {longDay(deleteOn)}</option>}
        {KEEP.map(([days, label]) => <option key={days} value={days}>{days ? `${label} from today` : label}</option>)}
      </select>
    </label>
  );
}
