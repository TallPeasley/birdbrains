'use client';

import { useState } from 'react';
import type { HomeSubject } from '@/lib/homeSubjects';
import { Hand, Ring } from './Hand';

/** The visitor does Quark's job once: tap the line where the working breaks. */
export default function FindTheStep({ ask, lines, wrong }: HomeSubject['find']) {
  const [picked, setPicked] = useState<number | null>(null);
  const found = picked === wrong;
  return (
    <div>
      <p className="font-semibold"><Hand>{ask}</Hand> Tap the line where it goes wrong.</p>
      <ol className="qs-find qs-hand -mx-[.75em] mt-4">
        {lines.map(([text], i) => (
          <li key={text}>
            <button type="button" aria-pressed={picked === i} data-state={picked === i && !found ? 'ok' : undefined} onClick={() => setPicked(i)}>
              {found && i === wrong ? <Ring draw><Hand>{text}</Hand></Ring> : <Hand>{text}</Hand>}
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className={`mt-5 min-h-[3.5rem] max-w-xl text-xl font-semibold ${found ? 'qs-red' : ''}`}>
        {picked === null ? '' : <Hand>{lines[picked][1]}</Hand>}
      </p>
    </div>
  );
}
