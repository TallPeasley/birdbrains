'use client';

import { useState } from 'react';

const HINTS = [
  'Draw it. What shape do the ladder, the wall and the ground make?',
  'One corner is a right angle. Which side is across from it?',
  'a² + b² = c². Which of the three do you not know yet?',
  'Check yourself: 3² plus your height squared should make 25.',
];

export default function HintLadder() {
  const [shown, setShown] = useState(1);
  return (
    <div>
      <p className="qs-h3 font-bold">A 5 m ladder leans on a wall. Its foot is 3 m from the wall. How high does it reach?</p>
      <ol className="qs-hand qs-hand-lg mt-5 grid gap-3" aria-live="polite">
        {HINTS.slice(0, shown).map((h) => <li key={h}>{h}</li>)}
      </ol>
      {shown < HINTS.length ? (
        <button type="button" className="qs-btn qs-btn--line mt-6" onClick={() => setShown(shown + 1)}>Next hint</button>
      ) : (
        <p className="mt-6 font-semibold">No answer given. That part is yours.</p>
      )}
    </div>
  );
}
