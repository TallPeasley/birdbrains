'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import DiagnosisResult from '@/components/diagnosis/DiagnosisResult';
import { api, ApiError } from '@/lib/api';
import { analyzeImage } from '@/lib/imageQuality';
import { preparePhoto } from '@/lib/photoPrep';
import { useSession } from '@/lib/session';
import type { DiagnosisCheck, DiagnosisFormInfo, DiagnosisList } from '@/types/birdBrains';

const MAX_PHOTOS = 6;
const message = (err: unknown, fallback: string) => (err instanceof Error ? (err instanceof ApiError ? err.detail : err.message) : fallback);
const day = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'America/Toronto' });

/**
 * Diagnosis mode, for testing accounts only: score a page of writing on a form, then compare
 * with a person's own scores. Which form, and everything it says, comes from the API.
 */
export default function DiagnosisMode() {
  const id = useId();
  const { ready, profile, activeStudentId, getToken } = useSession();
  const tester = profile?.tester === true;
  const [forms, setForms] = useState<DiagnosisFormInfo[]>([]);
  const [formId, setFormId] = useState('');
  const [label, setLabel] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [list, setList] = useState<DiagnosisList | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!tester || !activeStudentId) return;
    const token = await getToken();
    const [f, l] = await Promise.all([api.diagnosisForms(token), api.diagnosisChecks(token, activeStudentId)]);
    setForms(f);
    setFormId((now) => now || f[0]?.id || '');
    setList(l);
  }, [tester, activeStudentId, getToken]);

  useEffect(() => {
    load().catch((err) => setError(message(err, 'Could not load diagnosis mode.')));
  }, [load]);

  const add = async (picked: FileList | null) => {
    setError('');
    const next = [...files];
    for (const file of Array.from(picked ?? [])) {
      if (next.length >= MAX_PHOTOS) {
        setError(`Up to ${MAX_PHOTOS} photos.`);
        break;
      }
      try {
        const ready = await preparePhoto(file);
        if ((await analyzeImage(ready)).tier === 'TOO_BLURRY') setError(`${file.name} is too blurry to read. Please retake it.`);
        else next.push(ready);
      } catch (err) {
        setError(message(err, `Could not open ${file.name}.`));
      }
    }
    setFiles(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStudentId) return;
    if (!files.length) return setError('Add a photo of the page first.');
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.set('studentId', activeStudentId);
      form.set('formId', formId);
      form.set('label', label.trim());
      files.forEach((f) => form.append('files', f));
      const check = await api.diagnose(await getToken(), form);
      setFiles([]);
      setLabel('');
      setOpenId(check.checkId);
      setList((now) => ({ checks: [check, ...(now?.checks ?? [])], agreement: now?.agreement ?? [] }));
    } catch (err) {
      setError(message(err, 'Could not check this page. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const saveHandScores = async (check: DiagnosisCheck, scores: Record<string, number>) => {
    await api.setHandScores(await getToken(), check.checkId, scores);
    await load();
  };
  const remove = async (check: DiagnosisCheck) => {
    await api.deleteDiagnosis(await getToken(), check.checkId);
    setOpenId(null);
    await load();
  };

  const header = (
    <header className="space-y-2">
      <h1>Diagnosis mode</h1>
      <p className="max-w-2xl text-base text-slate-600">
        Score a page of handwriting on a form, see where to start, and compare with your own scores.
      </p>
    </header>
  );

  if (!ready) return null;
  if (!tester || !activeStudentId) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {header}
        <div className="card space-y-3 p-6 text-base">
          <p>{tester ? 'Switch to the Student view in the bar above to use diagnosis mode.' : 'Diagnosis mode is still being tested, so it isn’t open yet.'}</p>
          {!tester && <Link href="/dashboard" className="btn btn-primary">Go to your dashboard</Link>}
        </div>
      </div>
    );
  }

  const form = forms.find((f) => f.id === formId);
  const open = list?.checks.find((c) => c.checkId === openId);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {header}
      <form onSubmit={submit} noValidate className="card space-y-5 p-6">
        {forms.length > 1 && (
          <div>
            <label htmlFor={`${id}-form`} className="block text-sm font-semibold text-slate-900">Form</label>
            <select id={`${id}-form`} value={formId} onChange={(e) => setFormId(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:max-w-md">
              {forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        )}
        {form && <p className="text-base text-slate-700"><b>{form.name}.</b> {form.about}</p>}
        <div>
          <label htmlFor={`${id}-label`} className="block text-sm font-semibold text-slate-900">
            Label <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id={`${id}-label`} type="text" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="For example: Page 12" aria-describedby={`${id}-label-help`}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:max-w-md" />
          <p id={`${id}-label-help`} className="mt-1 text-sm text-slate-500">Use a number, not the student’s name.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">Photos of one piece of writing</p>
          <ul className="mt-2 flex flex-wrap items-center gap-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="inline-flex min-h-[2.5rem] max-w-full items-center gap-2 rounded-lg border border-slate-300 bg-white pl-3 text-sm text-slate-800">
                <span className="truncate">{f.name}</span>
                <button type="button" onClick={() => setFiles(files.filter((x) => x !== f))} disabled={busy} aria-label={`Remove ${f.name}`} className="grid h-10 w-10 place-items-center"><X className="h-4 w-4" aria-hidden /></button>
              </li>
            ))}
            {files.length < MAX_PHOTOS && (
              <li>
                <label className="inline-flex min-h-[2.5rem] cursor-pointer items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-slate-900 focus-within:outline focus-within:outline-2 focus-within:outline-indigo-600">
                  <ImagePlus className="h-5 w-5" aria-hidden /> Add a photo
                  <input type="file" accept="image/*" multiple disabled={busy} aria-label="Choose photos of the writing" className="sr-only" onChange={(e) => { void add(e.target.files); e.target.value = ''; }} />
                </label>
              </li>
            )}
          </ul>
          <p className="mt-2 text-sm text-slate-500">Names are blurred before the photo is saved. Photos are deleted after 90 days.</p>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button type="submit" disabled={busy || !formId} className="btn btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {busy ? 'Reading the page…' : 'Score this page'}
        </button>
      </form>

      {open && <DiagnosisResult key={open.checkId} check={open} onSave={(s) => saveHandScores(open, s)} onDelete={() => remove(open)} />}

      {list?.agreement.map((a) => (
        <section key={`${a.formId}-${a.formVersion}`} className="card space-y-3 p-6" aria-label={`Quark and your scores, ${a.formName}`}>
          <h2 className="text-xl font-bold text-slate-900">Quark and your scores</h2>
          <p className="text-base text-slate-700">
            {a.formName}, version {a.formVersion}: same score on <b>{a.same} of {a.compared}</b> items across {a.pages} {a.pages === 1 ? 'page' : 'pages'}, and within one point on {a.withinOne}.
            {' '}Quark scored higher on {a.higher} and lower on {a.lower}.
          </p>
          <ul className="divide-y divide-slate-200 text-base">
            {a.items.map((i) => (
              <li key={i.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span>{i.name}</span><span className="text-slate-600">same on {i.same} of {i.compared}</span></li>
            ))}
          </ul>
        </section>
      ))}

      {!!list?.checks.length && (
        <section className="card p-6" aria-label="Pages checked">
          <h2 className="text-xl font-bold text-slate-900">Pages checked</h2>
          <ul className="mt-3 divide-y divide-slate-200">
            {list.checks.map((c) => (
              <li key={c.checkId}>
                <button type="button" aria-expanded={c.checkId === openId} onClick={() => setOpenId(c.checkId === openId ? null : c.checkId)} className="flex min-h-[3rem] w-full flex-wrap items-center justify-between gap-x-4 py-2 text-left text-base">
                  <span className="font-semibold text-slate-900 underline underline-offset-4">{c.label || 'No label'}</span>
                  <span className="text-slate-600">{c.start ? `Start with ${c.start.name.toLowerCase()}` : 'No clear starting point'} · {day(c.checkedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
