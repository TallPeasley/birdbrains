'use client';

import { useState, type FormEvent } from 'react';
import type { HomeSubject } from '@/lib/homeSubjects';
import { Hand } from './Hand';

/** A small working copy of a Quark worksheet, built from the mistake at the top of the page. */
export default function WorksheetTry({ wrote, topic, right, setup, before, after, label, answers, yes, notYet, own, ownAnswer }: HomeSubject['sheet'] & { wrote: string }) {
  const [value, setValue] = useState('');
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const check = (e: FormEvent) => {
    e.preventDefault();
    const typed = value.trim().toLowerCase().replace(/^[−-]/, '');
    if (typed) setResult(answers.includes(typed) ? 'right' : 'wrong');
  };
  return (
    <div className="qs-sheet">
      <p className="qs-h3 font-extrabold">Sample worksheet: {topic}</p>
      <ol className="mt-6 grid gap-8">
        <li>
          <h3 className="font-bold">Step 1. See what went wrong</h3>
          <div className="mt-2 grid gap-y-3">
            <p>You wrote<br /><span className="qs-hand qs-red text-2xl"><Hand>{wrote}</Hand></span></p>
            <p>The right way<br /><span className="qs-hand text-2xl"><Hand>{right}</Hand></span></p>
          </div>
        </li>
        <li>
          <h3 className="font-bold">Step 2. Fix it with help</h3>
          <p className="qs-hand mt-2 text-2xl"><Hand>{setup}</Hand></p>
          <form className="qs-hand mt-1 flex flex-wrap items-center gap-x-2 gap-y-3 text-2xl" onSubmit={check}>
            <span><Hand>{before}</Hand></span>
            <input className="qs-input" inputMode={/^\d/.test(answers[0]) ? 'numeric' : 'text'} autoComplete="off" autoCapitalize="none" aria-label={label} value={value} onChange={(e) => { setValue(e.target.value); setResult(null); }} />
            {after && <span><Hand>{after}</Hand></span>}
            <button className="qs-btn qs-btn--line">Check</button>
          </form>
          <p role="status" className={`mt-3 min-h-[1.75rem] font-semibold ${result === 'wrong' ? 'qs-red' : ''}`}>
            {result && <Hand>{result === 'right' ? yes : notYet}</Hand>}
          </p>
        </li>
        <li>
          <h3 className="font-bold">Step 3. Try one on your own</h3>
          <p className="qs-hand mt-2 text-2xl"><Hand>{own}</Hand></p>
          <details className="mt-2">
            <summary className="qs-link inline-block cursor-pointer py-2">Check your answer</summary>
            <p className="qs-hand mt-1 text-2xl"><Hand>{ownAnswer}</Hand></p>
          </details>
        </li>
      </ol>
    </div>
  );
}
