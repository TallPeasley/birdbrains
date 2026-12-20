'use client';

import { useState } from 'react';
import { Hand } from './Hand';

/** A small working copy of a Quark worksheet, built from the mistake at the top of the page. */
export default function WorksheetTry() {
  const [value, setValue] = useState('');
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  return (
    <div className="qs-sheet">
      <p className="qs-h3 font-extrabold">Sample worksheet: vertex form</p>
      <ol className="mt-6 grid gap-8">
        <li>
          <h3 className="font-bold">Step 1. See what went wrong</h3>
          <div className="mt-2 grid gap-y-3">
            <p>You wrote<br /><span className="qs-hand qs-red text-2xl"><Hand>y = 2(x + 3)^2 − 9 + 5</Hand></span></p>
            <p>The right way<br /><span className="qs-hand text-2xl"><Hand>y = 2(x + 3)^2 − 18 + 5</Hand></span></p>
          </div>
        </li>
        <li>
          <h3 className="font-bold">Step 2. Fix it with help</h3>
          <p className="qs-hand mt-2 text-2xl"><Hand>y = 3(x^2 + 4x + 4 − 4) + 1</Hand></p>
          <form className="qs-hand mt-1 flex flex-wrap items-center gap-x-2 gap-y-3 text-2xl" onSubmit={(e) => { e.preventDefault(); if (value.trim()) setResult(value.trim().replace(/^[−-]/, '') === '12' ? 'right' : 'wrong'); }}>
            <span><Hand>y = 3(x + 2)^2 −</Hand></span>
            <input className="qs-input" inputMode="numeric" autoComplete="off" aria-label="Missing number" value={value} onChange={(e) => { setValue(e.target.value); setResult(null); }} />
            <span>+ 1</span>
            <button className="qs-btn qs-btn--line ml-2">Check</button>
          </form>
          <p role="status" className={`mt-3 min-h-[1.75rem] font-semibold ${result === 'wrong' ? 'qs-red' : ''}`}>
            {result === 'right' ? 'Yes. 4 × 3 = 12, so it comes out of the bracket as −12.' : result === 'wrong' ? 'Not yet. The −4 is inside the bracket. What multiplies the bracket?' : ''}
          </p>
        </li>
        <li>
          <h3 className="font-bold">Step 3. Try one on your own</h3>
          <p className="qs-hand mt-2 text-2xl"><Hand>y = 2x^2 − 8x + 3</Hand></p>
          <details className="mt-2">
            <summary className="qs-link inline-block cursor-pointer py-2">Check your answer</summary>
            <p className="qs-hand mt-1 text-2xl"><Hand>y = 2(x − 2)^2 − 5</Hand></p>
          </details>
        </li>
      </ol>
    </div>
  );
}
