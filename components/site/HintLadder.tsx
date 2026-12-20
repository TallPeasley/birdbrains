'use client';

import { useState } from 'react';
import type { HomeSubject } from '@/lib/homeSubjects';
import { Hand } from './Hand';

export default function HintLadder({ ask, steps }: HomeSubject['hints']) {
  const [shown, setShown] = useState(1);
  return (
    <div>
      <p className="qs-h3 font-bold">{ask}</p>
      <ol className="qs-hand qs-hand-lg mt-5 grid gap-3" aria-live="polite">
        {steps.slice(0, shown).map((h) => <li key={h}><Hand>{h}</Hand></li>)}
      </ol>
      {shown < steps.length ? (
        <button type="button" className="qs-btn qs-btn--line mt-6" onClick={() => setShown(shown + 1)}>Next hint</button>
      ) : (
        <p className="mt-6 font-semibold">No answer given. That part is yours.</p>
      )}
    </div>
  );
}
