/** The one worked example the home page follows from top to bottom. All of it is sample work: Grade 10 math. */
export type KindName = 'Concepts' | 'Strategy' | 'Procedure' | 'Calculation' | 'Communication' | 'Test habits';

/** `x^2` prints a raised 2 and `H_2` a lowered one. */
export type Sample = {
  hero: { question: string; lines: string[]; wrong: number; note: string; /** Quark's own working. The marked part is where the student's differs. */ solution: [step: string, start: string, marked: string][] };
  /** Two wrong answers: the start of the line, the ringed part, and why. */
  slip: [start: string, ringed: string, why: string];
  gap: [start: string, ringed: string, why: string];
  find: { ask: string; lines: [text: string, reply: string][]; wrong: number };
  /** Built from the ringed line in `hero`. */
  sheet: {
    topic: string; right: string; setup: string; before: string; after: string; label: string; answers: string[];
    yes: string; notYet: string; own: string; ownAnswer: string;
  };
  hints: { ask: string; steps: string[] };
  tests: [name: string, grade: number, lostTo: KindName][];
};

export const SAMPLE: Sample = {
  hero: {
    question: 'Write y = 2x^2 + 12x + 5 in vertex form.',
    lines: ['y = 2(x^2 + 6x) + 5', 'y = 2(x^2 + 6x + 9 − 9) + 5', 'y = 2(x + 3)^2 − 9 + 5', 'y = 2(x + 3)^2 − 4'],
    wrong: 2,
    note: '−9 × 2 = −18',
    solution: [
      ['Take out the 2', 'y = 2(x^2 + 6x) + 5', ''],
      ['Complete the square', 'y = 2(x^2 + 6x + 9 − 9) + 5', ''],
      ['Move the −9 out, times 2', 'y = 2(x + 3)^2 ', '− 18 + 5'],
      ['Answer', 'y = 2(x + 3)^2 − 13', ''],
    ],
  },
  slip: ['7 × 8 =', '54', '7 × 8 is 56.'],
  gap: ['1/2 + 1/3 =', '2/5', 'You can’t add the bottoms. The answer is 5/6.'],
  find: {
    ask: 'Solve 3(x − 4) = 2x + 5.', wrong: 1,
    lines: [
      ['3(x − 4) = 2x + 5', 'That line is copied correctly. Keep looking.'],
      ['3x − 4 = 2x + 5', 'That’s the one. The 3 multiplies both terms, so −4 should be −12. The answer is x = 17.'],
      ['3x − 2x = 5 + 4', 'This follows from the line above it, so Quark still gives credit. The mistake is earlier.'],
      ['x = 9', 'The answer is wrong, but this step isn’t. The mistake is earlier.'],
    ],
  },
  sheet: {
    topic: 'vertex form', right: 'y = 2(x + 3)^2 − 18 + 5', setup: 'y = 3(x^2 + 4x + 4 − 4) + 1',
    before: 'y = 3(x + 2)^2 −', after: '+ 1', label: 'Missing number', answers: ['12'],
    yes: 'Yes. 4 × 3 = 12, so it comes out of the bracket as −12.', notYet: 'Not yet. The −4 is inside the bracket. What multiplies the bracket?',
    own: 'y = 2x^2 − 8x + 3', ownAnswer: 'y = 2(x − 2)^2 − 5',
  },
  hints: {
    ask: 'A 5 m ladder leans on a wall. Its foot is 3 m from the wall. How high does it reach?',
    steps: ['Draw it. What shape do the ladder, the wall and the ground make?', 'One corner is a right angle. Which side is across from it?', 'a^2 + b^2 = c^2. Which of the three do you not know yet?', 'Check yourself: 3^2 plus your height squared should make 25.'],
  },
  tests: [['Linear systems', 81, 'Calculation'], ['Factoring', 74, 'Procedure'], ['Quadratics', 68, 'Procedure'], ['Similar triangles', 85, 'Concepts'], ['Trig ratios', 77, 'Procedure']],
};
