'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, UploadCloud } from 'lucide-react';
import { Shelf } from '@/components/student/Binders';
import { formatWhen } from '@/components/student/Diagnosis';
import { TierTag } from '@/components/billing/PlanGate';
import { mistakeName, uniqueMistakes } from '@/lib/errorCodes';
import { percent, type Binder } from '@/lib/binders';
import { hasFeature } from '@/lib/plans';
import { UPLOAD_MODE_FEATURE, UPLOAD_MODES, type UploadMode } from '@/lib/uploadModes';
import type { ApiUsage, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

/** The student's home: their binders, then a place to add work, the newest result and practice. */
export default function HomeBoard({ history, binders, usage, live, practice, onFiles, onSave, onMode, onOpen, onBinder, onTab }: {
  history: Stage2GradingAndAffectOutput[];
  binders: Binder[];
  usage: ApiUsage | null;
  live: boolean;
  practice: { line: string; ready: boolean } | null;
  /** Photos picked or dropped here: they open in the Upload tab, already being checked. */
  onFiles: (files: File[]) => void;
  /** Keep work in a binder without a check. */
  onSave: (files?: File[]) => void;
  onMode: (mode: UploadMode) => void;
  onOpen: (uploadId: string) => void;
  onBinder: (subject: string) => void;
  onTab: (tab: 'practice') => void;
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
  const take = (list: FileList | null) => {
    if (list?.length) (limitReached ? onSave : onFiles)(Array.from(list));
  };

  return (
    <div className="qs-board">
      <section aria-labelledby="board-binders" className="qs-board__binders">
        <h2 id="board-binders">Your binders</h2>
        <Shelf binders={binders} onOpen={onBinder} />
      </section>
      <section
        aria-labelledby="board-upload"
        className="qs-board__upload qs-pad"
        data-dragging={dragging || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          take(e.dataTransfer.files);
        }}
      >
        <h2 id="board-upload" className="qs-clear">{dragging ? 'Drop it here' : 'Add your work'}</h2>
        {limitReached ? (
          <>
            <p className="qs-clear">You’ve used all {usage.monthlyLimit} AI checks this month. They reset on the 1st. You can still save as much work as you like.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => onSave()} className="btn btn-lg btn-primary">Save work</button>
              <Link href="/plans" className="btn btn-lg btn-secondary">Get more checks</Link>
            </div>
          </>
        ) : (
          <>
            <p className="qs-clear">Send a photo and Quark checks every line, then files it in that subject’s binder. Or save anything to keep it.</p>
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
              <button type="button" onClick={() => onSave()} className="btn btn-lg btn-secondary">Save without checking</button>
            </div>
            <p className="qs-clear flex flex-wrap items-center gap-x-5 gap-y-1">
              {(['SLIDES_DECK', 'TEXTBOOK_ASSIST'] as const).map((m) => (
                <button key={m} type="button" onClick={() => onMode(m)} className="qs-boardlink">
                  {m === 'SLIDES_DECK' ? 'Slides or a PDF' : 'Textbook pages'}
                  <TierTag feature={UPLOAD_MODE_FEATURE[m]} locked={!hasFeature(plan, UPLOAD_MODE_FEATURE[m])} className="ml-2" />
                </button>
              ))}
              {usage && usage.remaining !== null && <span>{usage.remaining} of {usage.monthlyLimit} AI checks left this month. Saving is unlimited.</span>}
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

      <section aria-labelledby="board-practice" className="qs-board__practice">
        <h2 id="board-practice">Practice</h2>
        <p className={practice ? undefined : 'text-slate-600'}>{practice?.line ?? 'Your first practice worksheet is made from your first upload.'}</p>
        {practice && (
          <button type="button" onClick={() => onTab('practice')} className="btn btn-secondary mt-auto self-start">
            {practice.ready ? 'Start the worksheet' : 'Open practice'}
          </button>
        )}
      </section>
    </div>
  );
}
