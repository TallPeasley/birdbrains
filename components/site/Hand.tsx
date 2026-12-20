import { Fragment } from 'react';

/** Handwritten text. `x^2` prints a raised 2 and `H_2` a lowered one. */
export function Hand({ children }: { children: string }) {
  return (
    <>
      {children.split(/([\^_].)/g).map((part, i) =>
        part[0] === '^' && part.length === 2 ? <sup key={i}>{part[1]}</sup>
          : part[0] === '_' && part.length === 2 ? <sub key={i}>{part[1]}</sub>
            : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

/** The red pencil ring. Use it for the mistake and nothing else. */
export function Ring({ children, draw = false }: { children: React.ReactNode; draw?: boolean }) {
  return (
    <span className="qs-ring" data-draw={draw}>
      {children}
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" fill="none" aria-hidden>
        <path d="M95 5C70 1 14 0 5 6C-1 11 -1 29 5 34C14 40 84 40 94 35C101 30 101 11 96 6C93 3 86 2 76 1.5" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

export function Arrow() {
  return (
    <svg className="qs-arrow" viewBox="0 0 136 26" fill="none" aria-hidden>
      <path d="M3 16C40 10 88 9 130 13M112 3L131 13L114 24" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
