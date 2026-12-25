'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Download, Loader2, UploadCloud } from 'lucide-react';
import { formatWhen } from '@/components/student/Diagnosis';
import Rings, { MovingPage } from '@/components/student/Rings';
import { findPatterns, type Binder, type BinderPage, type Pattern } from '@/lib/binders';

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(new Date(iso).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }) : '');
const count = (n: number) => (n === 0 ? 'Empty' : n === 1 ? '1 page' : `${n} pages`);

/** The student's binders in a row, one per subject. */
export function Shelf({ binders, open, onOpen }: { binders: Binder[]; open?: string; onOpen: (subject: string) => void }) {
  return (
    <ul className="qs-shelf">
      {binders.map((b) => (
        <li key={b.subject}>
          <button type="button" data-paper={b.paper} data-empty={b.pages.length === 0 || undefined} aria-current={b.subject === open ? 'true' : undefined} onClick={() => onOpen(b.subject)}>
            <span className="qs-shelf__inside" aria-hidden><i /><i /></span>
            <span className="qs-shelf__cover" style={{ '--spine': `${1.1 + Math.min(b.pages.length, 20) * 0.045}rem` } as CSSProperties}>
            <span className="qs-shelf__spine" aria-hidden />
            <span className="qs-shelf__label"><strong>{b.name}</strong><span>{count(b.pages.length)}</span></span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A page being clipped in or taken out. `n` is new each time, so the same move can run twice. */
export interface RingMove { kind: 'in' | 'out'; title: string; note: string; n: number; id?: string }

/** One open binder: what keeps happening on the inside cover, the rings, then everything filed there. */
export default function BinderView({ binder, onOpen, onPractise, onUpload, onSave, swing = false, move, onDownload }: {
  binder: Binder;
  /** Just taken off the shelf: the cover swings open. */
  swing?: boolean;
  move?: RingMove | null;
  /** Take copies out as files. Resolves once they are in the browser's downloads. */
  onDownload: (pages: BinderPage[]) => Promise<void>;
  onOpen: (id: string) => void;
  onPractise: (gradingId: string) => void;
  /** Send work to be checked. */
  onUpload: () => void;
  /** Keep work here without a check. */
  onSave: () => void;
}) {
  // Newest grade first. The choice shows up once the binder holds more than one.
  const grades = [...new Set(binder.pages.map((p) => p.grade).filter((g): g is string => Boolean(g)))];
  const [picked, setPicked] = useState('');
  const grade = grades.includes(picked) ? picked : '';
  const pages = grade ? binder.pages.filter((p) => p.grade === grade) : binder.pages;
  const work = pages.filter((p) => p.kind === 'work');
  const sheets = work.filter((p) => p.worksheetReady);
  const other = pages.filter((p) => p.kind === 'slides' || p.kind === 'textbook');
  const saved = pages.filter((p) => p.kind === 'saved');
  const files = [...work, ...saved];
  // Pages ticked to download; null while nobody is choosing.
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const taking = files.filter((p) => chosen?.includes(p.id));
  const pick = chosen ? { chosen, toggle: (id: string) => setChosen((c) => c && (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])) } : undefined;
  const take = async () => {
    setBusy(true);
    setError('');
    try {
      await onDownload(taking);
      setChosen(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t download. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  // The cover is only there while it opens, so turning a phone or resizing the window never plays it again.
  const [opening, setOpening] = useState(swing);
  useEffect(() => {
    if (!swing) return;
    const timer = window.setTimeout(() => setOpening(false), 1050);
    return () => window.clearTimeout(timer);
  }, [swing]);
  // Bring the rings into view when something is about to happen on them below the fold.
  const body = useRef<HTMLDivElement>(null);
  const act = move?.n;
  useEffect(() => {
    if (!swing && !act) return;
    const top = body.current?.getBoundingClientRect().top ?? 0;
    if (top > window.innerHeight * 0.65) {
      window.scrollBy({ top: top - 150, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }, [swing, act]);
  const stack = binder.pages.length > 8 ? 3 : binder.pages.length > 2 ? 2 : 1;
  return (
    <section className="qs-binder" data-paper={binder.paper} data-swing={swing || undefined} data-opening={opening || undefined} data-act={move?.kind} aria-labelledby="binder-title">
      <header>
        <h2 id="binder-title">{binder.name} binder</h2>
        <div className="flex flex-wrap gap-3">
          {files.length > 0 && !chosen && <button type="button" onClick={() => { setChosen([]); setError(''); }} className="btn btn-secondary"><Download className="h-5 w-5" aria-hidden /> Download pages</button>}
          <button type="button" onClick={onSave} className="btn btn-secondary">Save {binder.name} work</button>
          <button type="button" onClick={onUpload} className="btn btn-primary"><UploadCloud className="h-5 w-5" aria-hidden /> Check {binder.name} work</button>
        </div>
      </header>
      {move && <p role="status" className="qs-binder__note">{move.note}</p>}
      {chosen && (
        <div className="qs-binder__take" role="group" aria-label="Download pages">
          <p><strong>Tick the pages you want.</strong> You get copies. The pages stay in your binder.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={!taking.length || busy} onClick={() => void take()}>
              {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />} {busy ? 'Getting your files…' : taking.length ? `Download ${count(taking.length)}` : 'Download'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setChosen(taking.length === files.length ? [] : files.map((p) => p.id))}>{taking.length === files.length ? 'Tick none' : 'Tick all'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setChosen(null)}>Cancel</button>
          </div>
          {error && <p role="alert" className="qs-red font-semibold">{error}</p>}
        </div>
      )}
      <div ref={body} className="qs-binder__body" data-stack={binder.pages.length ? stack : 0}>
        <div className="qs-binder__left"><Patterns binder={binder} onOpen={onOpen} /></div>
        <div className="qs-binder__right">
          <div className="qs-binder__pages">
            {binder.pages.length === 0 && (
              <p>Nothing in here yet. Save notes, worksheets and old tests to keep them, or send a photo of your {binder.name} work to have it checked.</p>
            )}
            {grades.length > 1 && (
              <div role="group" aria-label="Show work from" className="qs-binder__grades">
                {['', ...grades].map((g) => <button key={g} type="button" aria-pressed={g === grade} onClick={() => setPicked(g)}>{g || 'All grades'}</button>)}
              </div>
            )}
            <Pages title="Checked work" pages={work} onOpen={onOpen} pick={pick} added={move?.id} />
            <Pages title="Saved work" pages={saved} onOpen={onOpen} pick={pick} added={move?.id} />
            {!chosen && <Pages title="Practice worksheets" pages={sheets} onOpen={onPractise} worksheet />}
            {!chosen && <Pages title="Slides and textbook help" pages={other} onOpen={onOpen} />}
          </div>
        </div>
        {move && <MovingPage key={`page-${move.n}`} title={move.title} />}
        <Rings key={`rings-${move?.n ?? 0}`} />
        {opening && <span className="qs-binder__cover" aria-hidden><span><strong>{binder.name}</strong></span></span>}
      </div>
    </section>
  );
}

function Pages({ title, pages, onOpen, worksheet = false, pick, added }: {
  title: string; pages: BinderPage[]; onOpen: (id: string) => void; worksheet?: boolean;
  /** Set while pages are being chosen to download. */
  pick?: { chosen: string[]; toggle: (id: string) => void };
  /** The page that was just put in. */
  added?: string;
}) {
  if (!pages.length) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {pages.map((p) => (
          <li key={p.id} data-added={p.id === added || undefined}>
            {pick ? (
              <label className="qs-binder__tick">
                <input type="checkbox" checked={pick.chosen.includes(p.id)} onChange={() => pick.toggle(p.id)} />
                <span><strong>{p.title}</strong><small className="block">{formatWhen(p.when)}</small></span>
              </label>
            ) : (
              <button type="button" onClick={() => onOpen(p.id)}>
                <strong>{p.title}</strong>
                <span className="tabular-nums">{worksheet ? 'Worksheet' : p.result}</span>
                <small>{worksheet ? `From your ${day(p.when)} page` : formatWhen(p.when)}</small>
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Patterns({ binder, onOpen }: { binder: Binder; onOpen: (id: string) => void }) {
  const { repeating, quiet } = findPatterns(binder.graded);
  const pages = binder.graded.length;
  return (
    <section className="qs-patterns" aria-labelledby="patterns-title">
      <h3 id="patterns-title">What keeps coming up</h3>
      {pages < 2 ? (
        <p>{pages === 0 ? 'Add checked work' : 'Add one more checked page'} and Quark can look for mistakes that repeat.</p>
      ) : repeating.length === 0 ? (
        <p>No mistake is on more than one of your last {Math.min(5, pages)} pages.</p>
      ) : (
        <ol>{repeating.map((p) => <PatternRow key={p.code} pattern={p} line={`On ${p.pages.length} of your last ${p.outOf} pages`} onOpen={onOpen} />)}</ol>
      )}
      {quiet.length > 0 && (
        <>
          <h3>Not seen lately</h3>
          <ol data-quiet>{quiet.map((p) => <PatternRow key={p.code} pattern={p} line="Not on your last 3 pages" onOpen={onOpen} />)}</ol>
        </>
      )}
    </section>
  );
}

function PatternRow({ pattern: p, line, onOpen }: { pattern: Pattern; line: string; onOpen: (id: string) => void }) {
  return (
    <li>
      <strong>{p.name}</strong>
      <span className="block">{line}.</span>
      {p.help && <span className="block text-slate-600">{p.help}</span>}
      <span className="flex flex-wrap gap-x-4">
        {p.pages.map((page) => (
          <button key={page.id} type="button" className="qs-boardlink" onClick={() => onOpen(page.id)} aria-label={`Open ${page.title}, ${formatWhen(page.when)}`}>
            {day(page.when) || page.title}
          </button>
        ))}
      </span>
    </li>
  );
}
