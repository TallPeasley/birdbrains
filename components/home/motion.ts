'use client';

import { useEffect, useState } from 'react';

/** True when the visitor asked the OS for less motion. Starts false so the server HTML and first render match. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * Class and delay for one animated piece of a scene. Pieces start hidden and slide in
 * once `on` turns true; `delay` staggers them. The CSS lives in globals.css (.tour-fx).
 */
export function fx(on: boolean, delay = 0, extra = ''): { className: string; style: React.CSSProperties } {
  return {
    className: `tour-fx${on ? ' is-on' : ''}${extra ? ` ${extra}` : ''}`,
    style: { ['--d' as string]: `${delay}ms` },
  };
}
