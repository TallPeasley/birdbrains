export type KindName = 'Concepts' | 'Strategy' | 'Procedure' | 'Calculation' | 'Communication' | 'Test habits';

export const LEVELS = [
  { id: 'k3', name: 'K–3' },
  { id: 'g4', name: '4–6' },
  { id: 'g7', name: '7–8' },
  { id: 'g9', name: '9–12' },
] as const;
export type LevelId = (typeof LEVELS)[number]['id'];

/** One subject at one grade level. `x^2` prints a raised 2 and `H_2` a lowered one. */
export type Sample = {
  hero: { question: string; lines: string[]; wrong: number; note: [string, string] };
  /** Two wrong answers: the start of the line, the ringed part, and why. */
  slip: [start: string, ringed: string, why: string];
  gap: [start: string, ringed: string, why: string];
  find: { ask: string; lines: [text: string, reply: string][]; wrong: number };
  /** Built from the ringed line in `hero`. `topic` is also the line under the name on the binder. */
  sheet: {
    topic: string; right: string; setup: string; before: string; after: string; label: string; answers: string[];
    yes: string; notYet: string; own: string; ownAnswer: string;
  };
  hints: { ask: string; steps: string[] };
  tests: [name: string, grade: number, lostTo: KindName][];
};
export type Samples = Record<LevelId, Sample>;

export const COPIED = 'That line is copied correctly. Keep looking.';
export const FOLLOWS = 'This follows from the line above it. The mistake is earlier.';
