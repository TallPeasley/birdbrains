import { PILLARS, PILLAR_ORDER } from '@/lib/pillars';
import Reveal from './Reveal';

/**
 * "What are quarks?" A first-timer's explainer for the name: six quark flavours
 * (u, d, c, s, t, b, as on the Q7 brand mark) stand for the six pillars every mistake is
 * sorted into. The pairing is a picture, not physics. Nodes pulse in turn (CSS only);
 * reduced motion stops the pulse.
 */
const FLAVOURS = ['u', 'd', 'c', 's', 't', 'b'] as const;
const FLAVOUR_NAMES = ['up', 'down', 'charm', 'strange', 'top', 'bottom'];

export default function WhatAreQuarks() {
  // Six nodes around an ellipse (the orbital ring), starting at the top.
  const nodes = FLAVOURS.map((f, i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    return { f, x: 160 + Math.cos(a) * 120, y: 120 + Math.sin(a) * 78 };
  });

  return (
    <section aria-labelledby="quarks-heading" className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <Reveal>
        <p className="boson-eyebrow">New here?</p>
        <h2 id="quarks-heading" className="mt-2 font-display text-3xl font-extrabold tracking-display text-slate-900 sm:text-4xl">
          What are quarks?
        </h2>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">
          In physics, quarks are the tiny pieces inside every atom. There are exactly six kinds.
        </p>
        <p className="mt-3 max-w-xl text-lg leading-relaxed text-slate-600">
          Quark does the same thing to a mistake. Instead of a red X, it breaks the mistake down to its smallest
          piece and names which of <span className="font-semibold text-slate-900">six kinds</span> it is. We call those
          the six pillars. Each kind is fixed a different way, so you only practise what you actually got wrong.
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500">
          You’ll also see <span className="font-semibold text-slate-700">quirks</span>: those are the strengths Quark spots
          in each pillar, so it shows what went right as well as what went wrong.
        </p>
      </Reveal>

      <Reveal delay={120} className="relative">
        <div className="boson-blueprint absolute -inset-3 rounded-2xl border border-line sm:-inset-4" aria-hidden />
        <div className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_48px_-24px_rgba(15,23,42,0.3)] sm:p-6">
          <svg viewBox="0 0 320 240" className="mx-auto block w-full max-w-sm" role="img" aria-label="A core with six quark flavours around it, one for each pillar">
            <defs>
              <radialGradient id="qk-core" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#a5b4fc" />
                <stop offset="55%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#312e81" />
              </radialGradient>
            </defs>
            <ellipse cx="160" cy="120" rx="120" ry="78" fill="none" stroke="#c7d2fe" strokeWidth="1.5" />
            <ellipse cx="160" cy="120" rx="120" ry="78" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="6 10" className="quark-orbit" />
            <circle cx="160" cy="120" r="30" fill="url(#qk-core)" />
            <text x="160" y="125" textAnchor="middle" className="fill-white font-display text-[13px] font-bold">mistake</text>
            {nodes.map(({ f, x, y }, i) => {
              const p = PILLAR_ORDER[i];
              return (
                <g key={f} className="quark-node" style={{ ['--i' as string]: i }}>
                  <line x1="160" y1="120" x2={x} y2={y} stroke={PILLARS[p].color} strokeOpacity="0.25" strokeWidth="1" />
                  <circle cx={x} cy={y} r="17" fill="#fff" stroke={PILLARS[p].color} strokeWidth="2" />
                  <circle cx={x} cy={y} r="17" fill={PILLARS[p].color} className="quark-node__glow" />
                  <text x={x} y={y + 5} textAnchor="middle" className="font-mono text-[14px] font-semibold" fill={PILLARS[p].color}>
                    {f}
                  </text>
                </g>
              );
            })}
          </svg>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PILLAR_ORDER.map((p, i) => (
              <li key={p} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold text-white"
                  style={{ background: PILLARS[p].color }}
                  title={`${FLAVOUR_NAMES[i]} quark`}
                >
                  {FLAVOURS[i]}
                </span>
                <span className="truncate text-xs font-semibold text-slate-800 sm:text-sm">{PILLARS[p].short}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
