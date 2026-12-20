'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Arrow, Hand, Ring } from './Hand';

type Problem = { id: string; subject: string; soon?: boolean; question: string; lines: string[]; wrong: number; note: [string, string] };

/** One mistake per sheet. Math is the only subject graded today; the rest say "coming soon". */
const PROBLEMS: Problem[] = [
  { id: 'math', subject: 'Math', question: 'Write y = 2x^2 + 12x + 5 in vertex form.', lines: ['y = 2x^2 + 12x + 5', 'y = 2(x^2 + 6x) + 5', 'y = 2(x^2 + 6x + 9 − 9) + 5', 'y = 2(x + 3)^2 − 9 + 5', 'y = 2(x + 3)^2 − 4'], wrong: 3, note: ['−9 × 2 = −18.', 'A slip. You had the method.'] },
  { id: 'chemistry', subject: 'Chemistry', soon: true, question: 'How many grams of water form when 4 g of hydrogen burns?', lines: ['2H_2 + O_2 → 2H_2O', 'H_2: 4 g ÷ 2 g/mol = 2 mol', 'H_2O: 2 mol × ½ = 1 mol', '1 mol × 18 g/mol = 18 g'], wrong: 2, note: ['2 to 2 means 1 to 1.', 'A real gap: mole ratios.'] },
  { id: 'physics', subject: 'Physics', soon: true, question: 'A car speeds up from 5 m/s to 25 m/s in 4 s. How far does it go?', lines: ['a = (25 − 5) ÷ 4 = 5 m/s^2', 'd = final speed × time', 'd = 25 × 4', 'd = 100 m'], wrong: 1, note: ['The speed was changing.', 'A real gap: which equation fits.'] },
  { id: 'biology', subject: 'Biology', soon: true, question: 'Why does a red blood cell shrink in salt water?', lines: ['Salt water has more solute than the cell.', 'Water crosses by osmosis.', 'Water moves into the cell.', 'So the cell shrinks.'], wrong: 2, note: ['Water moves out, not in.', 'A real gap: direction.'] },
  { id: 'history', subject: 'History', soon: true, question: 'Was Vimy Ridge a turning point for Canada?', lines: ['Vimy changed how Canada saw itself.', 'All four divisions fought together.', 'Canada signed the treaty in 1918.', 'It signed as its own country.'], wrong: 2, note: ['It was signed in 1919.', 'A slip. Check the date.'] },
  { id: 'english', subject: 'English', soon: true, question: 'Should the school day start later? Argue your view.', lines: ['School should start at 9:30.', 'Teens need 8 to 10 hours of sleep.', 'My alarm goes off at 6:45.', 'So the day should start later.'], wrong: 2, note: ['How does this prove your point?', 'A real gap: explaining evidence.'] },
];

const BEAT_MS = 900;
const SEEN = 'qs-intro-seen';

/**
 * The opening. On a first visit the pad flips through every subject, comes back to math,
 * and only then shows the headline. Any key, tap or scroll skips to the end; repeat visits
 * and reduced motion start there. The headline is in the page for screen readers throughout.
 */
export default function PadHero() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'done'>('intro');

  useEffect(() => {
    if (phase === 'done') return;
    let seen = window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.scrollY > 40;
    try { seen ||= sessionStorage.getItem(SEEN) === '1'; } catch { /* private mode */ }
    if (seen) { setPhase('done'); return; }
    let n = 0;
    const finish = () => {
      window.clearInterval(timer);
      setIndex(0);
      setPhase('done');
      try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
    };
    const timer = window.setInterval(() => {
      n += 1;
      if (n >= PROBLEMS.length) finish();
      else setIndex(n);
    }, BEAT_MS);
    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    events.forEach((e) => window.addEventListener(e, finish, { once: true, passive: true }));
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, finish));
    };
  }, [phase]);

  return (
    <section className="qs-hero qs-pad" data-phase={phase} data-paper={PROBLEMS[index].id} aria-labelledby="hero-title">
      <noscript><style>{'.qs-reveal{opacity:1!important;clip-path:none!important;transform:none!important}'}</style></noscript>
      <div className="qs-wrap flex flex-1 flex-col">
        <div className="qs-subjects" role="group" aria-label="See an example from each subject">
          {PROBLEMS.map((p, i) => (
            <button key={p.id} type="button" aria-pressed={i === index} onClick={() => { setPhase('done'); setIndex(i); }}>
              {p.subject}
            </button>
          ))}
        </div>
        <div className="qs-sheets">
          {PROBLEMS.map((p, i) => (
            <div key={p.id} aria-hidden={i !== index}>
              <p className="font-semibold"><Hand>{p.question}</Hand> <span className="font-normal">{p.soon ? `${p.subject} is coming soon.` : 'Sample work.'}</span></p>
              <ol className="qs-working qs-hand">
                {p.lines.map((line, n) => (
                  <li key={line} className={n === p.wrong ? 'is-wrong' : undefined}>
                    {n === p.wrong ? (
                      <>
                        <Ring draw={i === index}><Hand>{line}</Hand></Ring>
                        <Arrow />
                        <span className="qs-note"><span className="sr-only">Mistake: </span>{p.note[0]}<br />{p.note[1]}</span>
                      </>
                    ) : <span><Hand>{line}</Hand></span>}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <div className="qs-hero__foot">
          <h1 id="hero-title" className="qs-h1 qs-reveal">See the step that went wrong.</h1>
          <div className="flex flex-col-reverse items-start gap-4 lg:flex-col lg:gap-5">
            <p className="qs-reveal qs-clear">Quark reads a photo of handwritten math, finds the line that broke, and builds practice for it. Try it with no account.</p>
            <Link href="/how-it-works" className="qs-btn w-full sm:w-auto">Try the sample</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
