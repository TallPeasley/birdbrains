'use client';

import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { formatWhen } from '@/components/student/Diagnosis';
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
            <span className="qs-shelf__spine" aria-hidden />
            <span className="qs-shelf__label"><strong>{b.name}</strong><span>{count(b.pages.length)}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** One open binder: what keeps happening in it, then everything filed there. */
export default function BinderView({ binder, onOpen, onPractise, onUpload, onSave }: {
  binder: Binder;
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
  return (
    <section className="qs-binder" data-paper={binder.paper} aria-labelledby="binder-title">
      <header className="qs-pad">
        <h2 id="binder-title" className="qs-clear">{binder.name} binder</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onSave} className="btn btn-secondary">Save {binder.name} work</button>
          <button type="button" onClick={onUpload} className="btn btn-primary"><UploadCloud className="h-5 w-5" aria-hidden /> Check {binder.name} work</button>
        </div>
      </header>
      {binder.pages.length === 0 ? (
        <p className="qs-binder__empty">Nothing in here yet. Save notes, worksheets and old tests to keep them, or send a photo of your {binder.name} work to have it checked.</p>
      ) : (
        <div className="qs-binder__open">
          <Patterns binder={binder} onOpen={onOpen} />
          <div className="qs-binder__pages">
            {grades.length > 1 && (
              <div role="group" aria-label="Show work from" className="qs-binder__grades">
                {['', ...grades].map((g) => <button key={g} type="button" aria-pressed={g === grade} onClick={() => setPicked(g)}>{g || 'All grades'}</button>)}
              </div>
            )}
            <Pages title="Checked work" pages={work} onOpen={onOpen} />
            <Pages title="Saved work" pages={saved} onOpen={onOpen} />
            <Pages title="Practice worksheets" pages={sheets} onOpen={onPractise} worksheet />
            <Pages title="Slides and textbook help" pages={other} onOpen={onOpen} />
          </div>
        </div>
      )}
    </section>
  );
}

function Pages({ title, pages, onOpen, worksheet = false }: { title: string; pages: BinderPage[]; onOpen: (id: string) => void; worksheet?: boolean }) {
  if (!pages.length) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {pages.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen(p.id)}>
              <strong>{p.title}</strong>
              <span className="tabular-nums">{worksheet ? 'Worksheet' : p.result}</span>
              <small>{worksheet ? `From your ${day(p.when)} page` : formatWhen(p.when)}</small>
            </button>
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
