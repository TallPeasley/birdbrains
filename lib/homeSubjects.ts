/**
 * Everything the home page shows for each binder. Math is the only subject Quark grades today;
 * the rest are samples and say so. Keep `status` in step with the Subjects page and
 * gradable_subjects in curricula.json. `x^2` prints a raised 2 and `H_2` a lowered one.
 */
export type KindName = 'Concepts' | 'Strategy' | 'Procedure' | 'Calculation' | 'Communication' | 'Test habits';

export type HomeSubject = {
  id: string;
  name: string;
  live?: boolean;
  status: string;
  covers: string;
  hero: { question: string; lines: string[]; wrong: number; note: [string, string] };
  /** Two wrong answers: the start of the line, the ringed part, and why. */
  slip: [start: string, ringed: string, why: string];
  gap: [start: string, ringed: string, why: string];
  find: { ask: string; lines: [text: string, reply: string][]; wrong: number };
  sheet: {
    topic: string; right: string; setup: string; before: string; after: string; label: string; answers: string[];
    yes: string; notYet: string; own: string; ownAnswer: string;
  };
  hints: { ask: string; steps: string[] };
  tests: [name: string, grade: number, lostTo: KindName][];
};

const COPIED = 'That line is copied correctly. Keep looking.';
const FOLLOWS = 'This follows from the line above it. The mistake is earlier.';

export const HOME_SUBJECTS: HomeSubject[] = [
  {
    id: 'math', name: 'Math', live: true, status: 'Graded today',
    covers: 'Number sense, fractions and ratios, algebra, geometry, functions, statistics and calculus',
    hero: { question: 'Write y = 2x^2 + 12x + 5 in vertex form.', lines: ['y = 2x^2 + 12x + 5', 'y = 2(x^2 + 6x) + 5', 'y = 2(x^2 + 6x + 9 − 9) + 5', 'y = 2(x + 3)^2 − 9 + 5', 'y = 2(x + 3)^2 − 4'], wrong: 3, note: ['−9 × 2 = −18.', 'A slip. You had the method.'] },
    slip: ['7 × 8 =', '54', '7 × 8 is 56.'],
    gap: ['1/2 + 1/3 =', '2/5', 'You can’t add the bottoms. The answer is 5/6.'],
    find: {
      ask: 'Solve 3(x − 4) = 2x + 5.', wrong: 1,
      lines: [
        ['3(x − 4) = 2x + 5', COPIED],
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
  },
  {
    id: 'chemistry', name: 'Chemistry', status: 'Grading next',
    covers: 'Matter, atoms and bonding, reactions, the mole, stoichiometry and equilibrium',
    hero: { question: 'How many grams of water form when 4 g of hydrogen burns?', lines: ['2H_2 + O_2 → 2H_2O', 'H_2: 4 g ÷ 2 g/mol = 2 mol', 'H_2O: 2 mol × ½ = 1 mol', '1 mol × 18 g/mol = 18 g'], wrong: 2, note: ['2 to 2 means 1 to 1.', 'A real gap: mole ratios.'] },
    slip: ['H_2O = 1 + 16 =', '17 g/mol', 'There are two hydrogens, so it’s 18.'],
    gap: ['H_2 + O_2 →', 'H_2O_2', 'To balance water, change the numbers in front, never the formula.'],
    find: {
      ask: 'Balance the equation for burning methane.', wrong: 2,
      lines: [
        ['CH_4 + O_2 → CO_2 + H_2O', 'The right formulas to start from. Keep looking.'],
        ['C: 1 and 1. Balanced.', 'One carbon on each side. That’s right. Keep looking.'],
        ['H: 4 and 2, so write H_4O.', 'That’s the one. Put a 2 in front instead: 2H_2O. The answer is CH_4 + 2O_2 → CO_2 + 2H_2O.'],
        ['CH_4 + O_2 → CO_2 + H_4O', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'mole ratios', right: 'H_2O: 2 mol × 2/2 = 2 mol', setup: 'N_2 + 3H_2 → 2NH_3',
      before: '3 mol H_2 makes', after: 'mol NH_3', label: 'Moles of ammonia', answers: ['2', 'two'],
      yes: 'Yes. 3 to 2, straight from the numbers in front.', notYet: 'Not yet. Look at the numbers in front of H_2 and NH_3.',
      own: 'How much NH_3 does 6 mol H_2 make?', ownAnswer: '4 mol NH_3',
    },
    hints: {
      ask: 'How many grams of table salt make 2 L of a 0.5 mol/L solution?',
      steps: ['What does mol/L tell you about one litre?', 'So how many moles are in 2 L?', 'Add up the molar mass of NaCl from the periodic table.', 'Check yourself: your grams divided by the molar mass should give 1.'],
    },
    tests: [['Atoms and bonding', 84, 'Concepts'], ['Naming compounds', 79, 'Communication'], ['Balancing', 72, 'Concepts'], ['The mole', 70, 'Calculation'], ['Stoichiometry', 63, 'Concepts']],
  },
  {
    id: 'physics', name: 'Physics', status: 'Grading next',
    covers: 'Forces and motion, energy, electricity and magnetism, waves and light',
    hero: { question: 'A car speeds up from 5 m/s to 25 m/s in 4 s. How far does it go?', lines: ['a = (25 − 5) ÷ 4 = 5 m/s^2', 'd = final speed × time', 'd = 25 × 4', 'd = 100 m'], wrong: 1, note: ['The speed was changing.', 'A real gap: which equation fits.'] },
    slip: ['72 km/h =', '25 m/s', '72 ÷ 3.6 is 20.'],
    gap: ['Steady speed, so', 'net force > 0', 'At a steady speed in a straight line the forces balance. Net force is zero.'],
    find: {
      ask: 'A ball drops 5 m. How fast is it going at the ground? Use g = 10 m/s^2.', wrong: 2,
      lines: [
        ['mgh = ½mv^2', 'Energy at the top equals energy at the bottom. That’s right. Keep looking.'],
        ['gh = ½v^2', 'The mass cancels on both sides. That’s right. Keep looking.'],
        ['10 × 5 = v^2', 'That’s the one. The ½ went missing. v^2 should be 100, so v = 10 m/s.'],
        ['v = 7.1 m/s', 'The answer is wrong, but this step isn’t. The mistake is earlier.'],
      ],
    },
    sheet: {
      topic: 'changing speed', right: 'd = average speed × time', setup: 'From 10 m/s to 20 m/s in 3 s',
      before: 'average speed =', after: 'm/s', label: 'Average speed', answers: ['15'],
      yes: 'Yes. Halfway between 10 and 20. Over 3 s, that’s 45 m.', notYet: 'Not yet. What is halfway between 10 and 20?',
      own: 'From 0 to 12 m/s in 5 s. How far?', ownAnswer: '6 × 5 = 30 m',
    },
    hints: {
      ask: 'A 3 kg box is pushed with 12 N. Friction is 3 N. What is its acceleration?',
      steps: ['Draw the box. Which way does each force point?', 'How much force is left over?', 'F = ma. Which two do you know now?', 'Check yourself: your answer times 3 should give 9.'],
    },
    tests: [['Motion graphs', 76, 'Strategy'], ['Equations of motion', 66, 'Strategy'], ['Forces', 71, 'Concepts'], ['Energy', 75, 'Strategy'], ['Circuits', 82, 'Calculation']],
  },
  {
    id: 'biology', name: 'Biology', status: 'Grading next',
    covers: 'Cells, genetics, ecology, evolution and body systems',
    hero: { question: 'Why does a red blood cell shrink in salt water?', lines: ['Salt water has more solute than the cell.', 'Water crosses by osmosis.', 'Water moves into the cell.', 'So the cell shrinks.'], wrong: 2, note: ['Water moves out, not in.', 'A real gap: direction.'] },
    slip: ['Body cells have', '23 chromosomes', 'It’s 23 pairs, so 46 in most human body cells.'],
    gap: ['Plants make oxygen, so they', 'never use it', 'Plants respire too, day and night.'],
    find: {
      ask: 'Two pea plants, both Tt, are crossed. What share of the offspring is short?', wrong: 2,
      lines: [
        ['T is tall, t is short.', 'That’s the key to the cross, and it’s right. Keep looking.'],
        ['Tt × Tt gives TT, Tt, Tt, tt', 'All four boxes are right. Keep looking.'],
        ['Tt is medium height.', 'That’s the one. T hides t, so Tt is tall. 3 in 4 are tall and 1 in 4 is short.'],
        ['1 tall, 2 medium, 1 short', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'osmosis', right: 'Water moves out of the cell.', setup: 'A red blood cell sits in pure water.',
      before: 'Water moves', after: 'and the cell swells.', label: 'In or out', answers: ['in', 'into', 'inside', 'inward', 'inwards'],
      yes: 'Yes. There is more solute inside, so water moves in.', notYet: 'Not yet. Write in or out. Which side has more solute?',
      own: 'Why does a wilted plant stand up after watering?', ownAnswer: 'Water moves into its cells and they push on their walls.',
    },
    hints: {
      ask: 'Why do you breathe faster when you run?',
      steps: ['What do working muscles need more of?', 'What do they make more of that has to leave?', 'Which process in the cell links the two?', 'Check yourself: did you use oxygen, carbon dioxide and respiration?'],
    },
    tests: [['Cells', 80, 'Concepts'], ['Osmosis lab', 69, 'Concepts'], ['Genetics', 73, 'Procedure'], ['Body systems', 83, 'Communication'], ['Evolution', 72, 'Concepts']],
  },
  {
    id: 'history', name: 'History', status: 'Planned',
    covers: 'Thinking with sources, building an argument and recalling the key facts',
    hero: { question: 'Was Vimy Ridge a turning point for Canada?', lines: ['Vimy changed how Canada saw itself.', 'All four divisions fought together.', 'Canada signed the treaty in 1918.', 'It signed as its own country.'], wrong: 2, note: ['It was signed in 1919.', 'A slip. Check the date.'] },
    slip: ['Canada entered WWII in', '1938', 'Canada declared war in September 1939.'],
    gap: ['The source is old, so', 'it’s true', 'Ask who made it, when and why.'],
    find: {
      ask: 'What does a 1917 army recruiting poster tell us?', wrong: 2,
      lines: [
        ['It was made to get men to sign up.', 'That’s its purpose, and it’s a good place to start. Keep looking.'],
        ['It makes joining look brave.', 'That’s a fair reading of the picture. Keep looking.'],
        ['So all of Canada backed the war.', 'That’s the one. A poster shows what its maker wanted people to think. Conscription split the country in 1917.'],
        ['The country was united.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'checking dates', right: 'Canada signed the treaty in 1919.', setup: 'The fighting stopped on November 11.',
      before: 'The year was', after: '', label: 'Year', answers: ['1918'],
      yes: 'Yes. The armistice was in 1918. The treaty came the next June.', notYet: 'Not yet. It was the year before the treaty.',
      own: 'Which came first, Vimy Ridge or the armistice?', ownAnswer: 'Vimy Ridge, in April 1917.',
    },
    hints: {
      ask: 'Why did Newfoundland join Canada in 1949?',
      steps: ['Who was running Newfoundland in the years before?', 'What did people hope Canada would offer them?', 'Look at the final vote. How close was it?', 'Check yourself: do you have one reason for joining and one against?'],
    },
    tests: [['Confederation', 82, 'Procedure'], ['First World War', 74, 'Communication'], ['The 1930s', 78, 'Concepts'], ['Source analysis', 67, 'Communication'], ['Essay', 70, 'Communication']],
  },
  {
    id: 'english', name: 'English', status: 'Planned',
    covers: 'Reading, essays, using evidence and writing',
    hero: { question: 'Should the school day start later? Argue your view.', lines: ['School should start at 9:30.', 'Teens need 8 to 10 hours of sleep.', 'My alarm goes off at 6:45.', 'So the day should start later.'], wrong: 2, note: ['How does this prove your point?', 'A real gap: explaining evidence.'] },
    slip: ['The dogs', 'barks all night', 'Dogs bark. The verb has to match.'],
    gap: ['The quote says it, so', 'it’s proven', 'A quote needs a sentence that explains how it helps your point.'],
    find: {
      ask: 'Can we trust the narrator? Use the story.', wrong: 2,
      lines: [
        ['The narrator says he never lies.', 'That’s evidence from the story. Keep looking.'],
        ['Then he hides the letter.', 'Good evidence too. Keep looking.'],
        ['So he is telling the truth.', 'That’s the one. Hiding the letter points the other way. The evidence says be careful.'],
        ['We can trust him.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'explaining evidence', right: 'My alarm goes off at 6:45, so I only sleep 6 hours.', setup: 'Teens need at least 8 hours of sleep.',
      before: 'With 6 hours, I am', after: 'hours short.', label: 'Hours short', answers: ['2', 'two'],
      yes: 'Yes. Now the evidence says why the start time matters.', notYet: 'Not yet. How far is 6 from 8?',
      own: 'Explain this evidence: The bus comes at 7:10.', ownAnswer: 'So I skip breakfast and start the day hungry.',
    },
    hints: {
      ask: 'What does the storm in the last chapter tell us about the hero?',
      steps: ['What happens right before the storm starts?', 'Which words make the storm feel angry or sad?', 'When does the hero feel the same way?', 'Check yourself: does your answer quote one exact word?'],
    },
    tests: [['Short story', 79, 'Communication'], ['Poetry response', 72, 'Concepts'], ['Opinion essay', 68, 'Concepts'], ['Grammar quiz', 86, 'Procedure'], ['Novel essay', 71, 'Concepts']],
  },
];
