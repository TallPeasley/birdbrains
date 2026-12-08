'use client';

import { useEffect, useRef } from 'react';

/**
 * A large statement whose words light up one by one as it scrolls through the screen.
 * Scroll position is written to a CSS variable (--p, 0 to 1) on the element, so React
 * never re-renders while scrolling. With reduced motion every word is simply shown.
 */
export default function ScrollStatement({
  lead,
  accent,
  as: Tag = 'p',
  mode = 'scroll',
}: {
  lead: string;
  accent: string;
  as?: 'p' | 'h1' | 'h2';
  /** scroll: words light up with scroll position. load: they light up in turn once, on page load. */
  mode?: 'scroll' | 'load';
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const words = [...lead.split(' ').map((w) => ({ w, accent: false })), ...accent.split(' ').map((w) => ({ w, accent: true }))];

  useEffect(() => {
    const el = ref.current;
    if (!el || mode === 'load') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top of the text reaches 85% down the screen, 1 when its bottom reaches 40%.
      const start = vh * 0.85;
      const end = vh * 0.4;
      const p = (start - r.top) / (start - end + r.height);
      el.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [mode]);

  return (
    <Tag
      ref={ref}
      className={`scroll-statement${mode === 'load' ? ' scroll-statement--load' : ''} mx-auto max-w-4xl text-balance text-center font-display text-3xl font-extrabold leading-[1.12] tracking-display text-slate-900 sm:text-5xl lg:text-6xl`}
      style={{ ['--n' as string]: words.length }}
    >
      {words.map(({ w, accent: isAccent }, i) => (
        <span
          key={i}
          className={`scroll-statement__word${isAccent ? ' text-brand' : ''}`}
          style={{ ['--i' as string]: i }}
        >
          {w}{' '}
        </span>
      ))}
    </Tag>
  );
}
