'use client';

import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/**
 * Fades and lifts its content in the first time it scrolls into view.
 * Content that is already on screen when the page loads, or any content when JavaScript
 * is off, is never hidden: only blocks found below the fold on mount wait for the scroll.
 * Reduced motion is handled in CSS (.reveal), so nothing moves for those visitors.
 */
export default function Reveal({
  as: Tag = 'div',
  children,
  className,
  delay = 0,
  ...rest
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  delay?: number;
  [key: string]: unknown;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'idle' | 'pending' | 'shown'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already visible: leave it alone
    setState('pending');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState('shown');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal={state}
      className={`reveal${className ? ` ${className}` : ''}`}
      style={delay ? { ['--d' as string]: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}
