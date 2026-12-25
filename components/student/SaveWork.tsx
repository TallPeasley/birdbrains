'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, FileText, Loader2, UploadCloud } from 'lucide-react';
import { api } from '@/lib/api';
import { shortSubject } from '@/lib/binders';
import { DEFAULT_COURSE, parseCourse, uploadSubjects, type SubjectId } from '@/lib/curricula';
import { inDays, KEEP, longDay, type KeepDays } from '@/lib/keep';
import { preparePhoto } from '@/lib/photoPrep';
import { useSession } from '@/lib/session';
import type { ApiSavedWork } from '@/types/birdBrains';

const MB = 1024 * 1024;
const MAX_FILES = 25;
const ACCEPT = 'image/*,.pdf,.docx,.pptx';
const TYPES = /^image\/(jpeg|png|webp)$/;
const NAMES = /\.(pdf|docx|pptx|jpe?g|png|webp)$/i;

/** Put work in a binder as it is: no AI check, and nothing counted. */
export default function SaveWork({ studentId, course, subject, initialFiles, onSaved, onCancel }: {
  studentId: string;
  course?: string | null;
  /** The binder it was started from. */
  subject?: SubjectId;
  initialFiles?: File[];
  onSaved: (saved: ApiSavedWork) => void;
  onCancel: () => void;
}) {
  const { live, getToken } = useSession();
  const subjects = uploadSubjects(course ?? DEFAULT_COURSE);
  const own = parseCourse(course ?? DEFAULT_COURSE)?.subject.id;
  const [binder, setBinder] = useState<SubjectId>(subjects.find((s) => s.id === (subject ?? own))?.id ?? subjects[0].id);
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [keep, setKeep] = useState<KeepDays>(0);
  const [blur, setBlur] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const add = async (list: File[]) => {
    setError('');
    const ready: File[] = [];
    for (const f of list) {
      try {
        // iPhone photos become JPEG and huge ones are shrunk. Documents pass through.
        const file = await preparePhoto(f);
        if (!TYPES.test(file.type) && !NAMES.test(file.name)) setError(`${f.name} can’t be saved. Use a photo, PDF, Word or PowerPoint file.`);
        else ready.push(file);
      } catch (err) {
        setError((err as Error).message);
      }
    }
    setFiles((prev) => [...prev, ...ready]);
  };

  const taken = useRef<File[] | undefined>(undefined);
  useEffect(() => {
    if (!initialFiles?.length || taken.current === initialFiles) return;
    taken.current = initialFiles;
    void add(initialFiles);
  }, [initialFiles]);

  const tooBig = files.some((f) => f.size > 25 * MB) || files.reduce((n, f) => n + f.size, 0) > 30 * MB;
  const problem = files.length > MAX_FILES ? `You can save ${MAX_FILES} files at a time. Take some out and save them next.`
    : tooBig ? 'You can save 30 MB at a time, and 25 MB in one file. Take some out and save them next.' : '';

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!files.length || problem || busy) return;
    setBusy(true);
    setError('');
    try {
      if (!live) {
        const base = parseCourse(DEFAULT_COURSE)!;
        onSaved({
          savedId: `demo-saved-${Date.now()}`, studentId, course: `${base.curriculum.id}.${base.grade.id}.${binder}`,
          title: title.trim() || files[0].name.replace(/\.[^.]+$/, ''), savedAt: new Date().toISOString(), deleteOn: inDays(keep),
          files: files.map((f) => ({ name: f.name, mimeType: f.type, bytes: f.size })),
        });
        return;
      }
      const form = new FormData();
      form.set('subject', binder);
      form.set('title', title.trim());
      form.set('keepDays', String(keep));
      form.set('blurNames', String(blur));
      files.forEach((f) => form.append('files', f, f.name));
      onSaved(await api.saveWork(await getToken(), studentId, form));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t save. Please try again.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="qs-save" aria-labelledby="save-title">
      <div>
        <h2 id="save-title">Save to a binder</h2>
        <p>Notes, worksheets, marked tests, anything you want to find again. Quark keeps it as it is and doesn’t check it, so it never uses one of your AI checks.</p>
      </div>
      <div className="qs-save__drop" onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void add(Array.from(e.dataTransfer.files)); }}>
        {files.length > 0 && (
          <ul>
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`}>
                <FileText className="h-5 w-5 flex-none" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <button type="button" className="qs-boardlink" onClick={() => setFiles((all) => all.filter((_, n) => n !== i))} aria-label={`Take out ${f.name}`}>Take out</button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => picker.current?.click()} className="btn btn-secondary"><UploadCloud className="h-5 w-5" aria-hidden /> {files.length ? 'Add more files' : 'Choose files'}</button>
          <button type="button" onClick={() => camera.current?.click()} className="btn btn-secondary hidden [@media(pointer:coarse)]:inline-flex"><Camera className="h-5 w-5" aria-hidden /> Take a photo</button>
        </div>
        <p className="text-slate-600">Photos, PDF, Word or PowerPoint. Up to 25 files or 30 MB at a time.</p>
        <input ref={picker} type="file" multiple accept={ACCEPT} className="hidden" aria-label="Choose files to save"
          onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Take a photo to save"
          onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-1 font-semibold">Binder
          <select value={binder} onChange={(e) => setBinder(e.target.value as SubjectId)}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{shortSubject(s.id)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 font-semibold">Name (optional)
          <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Unit 3 notes" />
        </label>
        <label className="grid content-start gap-1 font-semibold">Keep it for
          <select value={keep} onChange={(e) => setKeep(Number(e.target.value) as KeepDays)}>
            {KEEP.map(([days, label]) => <option key={days} value={days}>{label}</option>)}
          </select>
          <span className="font-normal text-slate-600">{keep ? `Quark deletes it on ${longDay(inDays(keep)!)}.` : 'You can change this later.'}</span>
        </label>
        <div className="grid content-start gap-1">
          <label className="qs-save__blur"><input type="checkbox" checked={blur} onChange={(e) => setBlur(e.target.checked)} /> Blur names in photos</label>
          <span className="text-slate-600">{blur ? 'Names, dates, emails and phone numbers are blurred for good.' : 'Photos are saved with any names showing. Location details still come off.'}</span>
        </div>
      </div>
      {(problem || error) && <p role="alert" className="qs-red font-semibold">{problem || error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={!files.length || Boolean(problem) || busy} className="btn btn-lg btn-primary">
          {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />} {busy ? 'Saving…' : `Save to ${shortSubject(binder)}`}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-lg btn-secondary">Cancel</button>
      </div>
      <p className="text-slate-600">PDF, Word and PowerPoint files are kept exactly as they are. Photos you send to be checked are always blurred.</p>
    </form>
  );
}
