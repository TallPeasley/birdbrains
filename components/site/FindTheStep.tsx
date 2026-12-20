'use client';

import { useState } from 'react';
import { Hand, Ring } from './Hand';

const LINES = [
  { text: '3(x − 4) = 2x + 5', reply: 'That line is the question, copied correctly. Keep looking.' },
  { text: '3x − 4 = 2x + 5', reply: 'That’s the one. The 3 multiplies both terms, so −4 should be −12. The answer is x = 17.' },
  { text: '3x − 2x = 5 + 4', reply: 'This follows from the line above it, so Quark still gives credit. The mistake is earlier.' },
  { text: 'x = 9', reply: 'The answer is wrong, but this step isn’t. The mistake is earlier.' },
];
const WRONG = 1;

/** The visitor does Quark's job once: tap the line where the working breaks. */
export default function FindTheStep() {
  const [picked, setPicked] = useState<number | null>(null);
  const found = picked === WRONG;
  return (
    <div>
      <p className="font-semibold">Solve 3(x − 4) = 2x + 5. Tap the line where it goes wrong.</p>
      <ol className="qs-find qs-hand -mx-[.75em] mt-4">
        {LINES.map((l, i) => (
          <li key={l.text}>
            <button type="button" aria-pressed={picked === i} data-state={picked === i && !found ? 'ok' : undefined} onClick={() => setPicked(i)}>
              {found && i === WRONG ? <Ring draw><Hand>{l.text}</Hand></Ring> : <Hand>{l.text}</Hand>}
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className={`mt-5 min-h-[3.5rem] max-w-xl text-xl font-semibold ${found ? 'qs-red' : ''}`}>
        {picked === null ? '' : LINES[picked].reply}
      </p>
    </div>
  );
}
