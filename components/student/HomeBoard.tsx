'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Lock, UploadCloud } from 'lucide-react';
import { formatWhen, percent } from '@/components/student/Diagnosis';
import { collectQuirks } from '@/components/student/QuirkCollection';
import { TierTag } from '@/components/billing/PlanGate';
import { mistakeName, uniqueMistakes } from '@/lib/errorCodes';
import { pillarFor } from '@/lib/pillars';
import { hasFeature } from '@/lib/plans';
import { UPLOAD_MODE_FEATURE, UPLOAD_MODES, type UploadMode } from '@/lib/uploadModes';
import type { ApiBatch, ApiUsage, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

export interface PastUpload {
  id: string;
  title: string;
  when?: string;
  /** Score as a percentage, or what the upload is when it is not graded. */
  result: string;
}

/** Graded work, slides and textbook pages in one list, newest first. */
export function pastUploads(history: Stage2GradingAndAffectOutput[], batches: ApiBatch[]): PastUpload[] {
  return [
    ...history.map((g) => ({ id: g.gradingId, title: g.topic || 'Untitled upload', when: g.gradedAt, result: `${percent(g)}%` })),
    ...batches.map((b) => ({
      id: b.batchId,
      title: b.unitTopic,
      when: b.uploadedAt,
      result: b.status === 'FAILED' ? 'Not read' : b.uploadMode === 'SLIDES_DECK' ? 'Slides' : 'Textbook',
    })),
  ].sort((a, b) => (b.when ?? '').localeCompare(a.when ?? ''));
}

/** The student's home: everything on one screen, each sheet opening its tab. Uploading comes first. */
export default function HomeBoard({ history, batches, usage, live, practice, onFiles, onMode, onOpen, onTab }: {
  history: Stage2GradingAndAffectOutput[];
  batches: ApiBatch[];
  usage: ApiUsage | null;
  live: boolean;
  practice: { line: string; ready: boolean } | null;
  /** Photos picked or dropped here: they open in the Upload tab, already being checked. */
  onFiles: (files: File[]) => void;
  onMode: (mode: UploadMode) => void;
  onOpen: (uploadId: string) => void;
  onTab: (tab: 'practice' | 'quirks' | 'results') => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia('(pointer: coarse)').matches), []);

  const plan = live ? (usage?.plan ?? 'free') : 'max';
  const limitReached = usage !== null && !hasFeature(usage.plan, 'unlimited_uploads') && usage.remaining === 0;
  const latest = history[0];
  const mistakes = latest ? uniqueMistakes(latest.entityExtractions) : [];
  const past = pastUploads(history, batches);
  const quirks = collectQuirks(history);
  const subjects = [...new Set(history.map((g) => g.subject ?? 'math'))];
  const take = (list: FileList | null) => {
    if (list?.length) onFiles(Array.from(list));
  };

  return (
    <div className="qs-board">
      <section
        aria-labelledby="board-upload"
        className="qs-board__upload qs-pad"
        data-dragging={dragging || undefined}
        onDragOver={(e) => {
          if (limitReached) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          if (limitReached) return;
          e.preventDefault();
          setDragging(false);
          take(e.dataTransfer.files);
        }}
      >
        <h2 id="board-upload" className="qs-clear">{dragging ? 'Drop it here' : 'Upload your work'}</h2>
        {limitReached ? (
          <>
            <p className="qs-clear">You’ve used all your Free uploads this month. They reset on the 1st.</p>
            <Link href="/plans" className="btn btn-lg btn-primary">Upgrade for more uploads</Link>
          </>
        ) : (
          <>
            <p className="qs-clear">Send a photo of your handwritten work. Quark checks every line and shows you where it went wrong.</p>
            <div className="flex flex-wrap gap-3">
              {touch && (
                <button type="button" onClick={() => camera.current?.click()} className="btn btn-lg btn-primary">
                  <Camera className="h-5 w-5" aria-hidden /> Take a photo
                </button>
              )}
              <button type="button" onClick={() => picker.current?.click()} className={`btn btn-lg ${touch ? 'btn-secondary' : 'btn-primary'}`}>
                <UploadCloud className="h-5 w-5" aria-hidden /> Choose photos
              </button>
              {!touch && (
                <button type="button" onClick={() => onMode('WORKSHEET_PHOTO')} className="btn btn-lg btn-secondary">Use my phone</button>
              )}
            </div>
            <p className="qs-clear flex flex-wrap items-center gap-x-5 gap-y-1">
              {(['SLIDES_DECK', 'TEXTBOOK_ASSIST'] as const).map((m) => (
                <button key={m} type="button" onClick={() => onMode(m)} className="qs-boardlink">
                  {m === 'SLIDES_DECK' ? 'Slides or a PDF' : 'Textbook pages'}
                  <TierTag feature={UPLOAD_MODE_FEATURE[m]} locked={!hasFeature(plan, UPLOAD_MODE_FEATURE[m])} className="ml-2" />
                </button>
              ))}
              {usage && usage.remaining !== null && <span>{usage.remaining} of {usage.monthlyLimit} uploads left this month</span>}
            </p>
          </>
        )}
        <input ref={picker} type="file" multiple accept={UPLOAD_MODES.WORKSHEET_PHOTO.accept} className="hidden" aria-label="Choose photos of your work"
          onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Take a photo of your work"
          onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      </section>

      <section aria-labelledby="board-latest" className="qs-board__latest">
        <h2 id="board-latest">Latest result</h2>
        {latest ? (
          <>
            <p><strong className="block text-lg">{latest.topic || 'Your upload'}</strong>
              <span className="text-slate-600">{[formatWhen(latest.gradedAt), `${percent(latest)}%`].filter(Boolean).join(' · ')}</span></p>
            {mistakes.length ? (
              <ul className="qs-board__list">
                {mistakes.slice(0, 3).map((m) => <li key={m.misconceptionId}>{mistakeName(m.misconceptionId)}</li>)}
                {mistakes.length > 3 && <li className="text-slate-600">and {mistakes.length - 3} more</li>}
              </ul>
            ) : <p>No mistakes found.</p>}
            <button type="button" onClick={() => onOpen(latest.gradingId)} className="btn btn-secondary mt-auto self-start">Open the diagnosis</button>
          </>
        ) : <p className="text-slate-600">Your first diagnosis opens here as soon as your photo has been checked.</p>}
      </section>

      <section aria-labelledby="board-past" className="qs-board__third">
        <h2 id="board-past">Past uploads</h2>
        {past.length ? (
          <>
            <ul className="qs-board__rows">
              {past.slice(0, 3).map((u) => (
                <li key={u.id}>
                  <button type="button" onClick={() => onOpen(u.id)}>
                    <span className="min-w-0 truncate">{u.title}</span><span className="shrink-0 tabular-nums">{u.result}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => onOpen(past[0].id)} className="qs-boardlink mt-auto self-start">
              {past.length > 3 ? `See all ${past.length}` : 'See details'}
            </button>
          </>
        ) : <p className="text-slate-600">Nothing yet.</p>}
      </section>

      <section aria-labelledby="board-practice" className="qs-board__third">
        <h2 id="board-practice">Practice</h2>
        <p className={practice ? undefined : 'text-slate-600'}>{practice?.line ?? 'Your first practice worksheet is made from your first upload.'}</p>
        {practice && (
          <button type="button" onClick={() => onTab('practice')} className="btn btn-secondary mt-auto self-start">
            {practice.ready ? 'Start the worksheet' : 'Open practice'}
          </button>
        )}
      </section>

      <section aria-labelledby="board-quirks" className="qs-board__third">
        <h2 id="board-quirks">Quirks</h2>
        <p className="text-slate-600">{quirks.filter((q) => q.total > 0).length} of 6 collected</p>
        <ul className="qs-tokens">
          {quirks.map((q) => {
            const p = pillarFor(q.pillar, subjects);
            return (
              <li key={q.pillar} title={`${p.short}: ${q.total ? 'collected' : 'not yet'}`} data-have={q.total > 0} style={{ '--pillar': p.color } as React.CSSProperties}>
                <span aria-hidden>{q.total ? p.short.charAt(0) : <Lock className="h-4 w-4" />}</span>
                <span className="sr-only">{p.short}: {q.total ? 'collected' : 'not yet'}</span>
              </li>
            );
          })}
        </ul>
        {history.length > 0 && <button type="button" onClick={() => onTab('quirks')} className="qs-boardlink mt-auto self-start">See your quirks</button>}
      </section>
    </div>
  );
}
