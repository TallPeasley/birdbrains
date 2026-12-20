import { COPIED, FOLLOWS, type Samples } from './types';

export const chemistry: Samples = {
  k3: {
    hero: { question: 'Is sand a solid or a liquid? Say how you know.', lines: ['Sand pours out of a cup.', 'Water pours too.', 'So sand is a liquid.', 'It just isn’t wet.'], wrong: 2, note: ['Each grain keeps its shape.', 'A real gap: solids can pour.'] },
    slip: ['Ice is a', 'liquid', 'Ice is frozen water. It’s a solid.'],
    gap: ['The sugar in the water', 'is gone', 'It’s still there, in bits too small to see. The water tastes sweet.'],
    find: {
      ask: 'What happens to a puddle on a sunny day?', wrong: 2,
      lines: [
        ['The sun warms the puddle.', 'That’s right. Keep looking.'],
        ['The puddle gets smaller.', 'You can see that happen. Keep looking.'],
        ['The water is gone forever.', 'That’s the one. The water goes into the air. Later it can come back as rain.'],
        ['Now Earth has less water.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'solids and liquids', right: 'Sand is a solid. Each grain keeps its shape.', setup: 'Rice pours too. Look at one grain.',
      before: 'One grain is a', after: '', label: 'Solid or liquid', answers: ['solid'],
      yes: 'Yes. One grain keeps its shape, so rice is a solid.', notYet: 'Not yet. Write solid or liquid. Does one grain change shape?',
      own: 'Is honey a solid or a liquid?', ownAnswer: 'A liquid. It takes the shape of the jar.',
    },
    hints: {
      ask: 'Why does an ice cube get smaller in your hand?',
      steps: ['Is your hand warmer or colder than the ice?', 'What does the warmth do to the ice?', 'Look at your hand. Where did the ice go?', 'Check yourself: did you use the words solid and liquid?'],
    },
    tests: [['Materials', 86, 'Communication'], ['Solids, liquids', 70, 'Concepts'], ['Melting', 75, 'Concepts'], ['Water cycle', 72, 'Concepts'], ['Mixing', 81, 'Communication']],
  },
  g4: {
    hero: { question: 'Salt is stirred into water. How can you get it back?', lines: ['Salt and water make a mixture.', 'The salt dissolves.', 'A paper filter will catch it.', 'So I filter the salt out.'], wrong: 2, note: ['Dissolved salt slips through.', 'A real gap: dissolving.'] },
    slip: ['Water boils at', '10 °C', 'It’s 100 °C. A zero went missing.'],
    gap: ['Melting and dissolving', 'are the same', 'Melting takes heat. Dissolving takes something to spread into, like water.'],
    find: {
      ask: 'A nail rusts outside. Is that a chemical change?', wrong: 2,
      lines: [
        ['The nail turns orange and flaky.', 'That’s what you would see. Keep looking.'],
        ['Iron joins with oxygen from the air.', 'That’s right, and water helps it happen. Keep looking.'],
        ['It is still the same iron.', 'That’s the one. Rust is a new substance, so this is a chemical change.'],
        ['So it’s a physical change.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'separating mixtures', right: 'Let the water evaporate. The salt stays behind.', setup: 'You add water to sand and salt, then filter it.',
      before: 'The filter catches the', after: '', label: 'Sand or salt', answers: ['sand'],
      yes: 'Yes. Sand doesn’t dissolve, so the filter catches it.', notYet: 'Not yet. Write sand or salt. Which one doesn’t dissolve?',
      own: 'How do you get iron filings out of sand?', ownAnswer: 'Use a magnet. It picks up the iron and leaves the sand.',
    },
    hints: {
      ask: 'How could you make a sugar cube dissolve faster?',
      steps: ['What has to touch the sugar for it to dissolve?', 'What could you change about the water?', 'What could you change about the cube?', 'Check yourself: do you have a reason for each idea?'],
    },
    tests: [['States of matter', 82, 'Procedure'], ['Mixtures', 68, 'Concepts'], ['Dissolving lab', 71, 'Communication'], ['Kinds of change', 66, 'Concepts'], ['Properties', 85, 'Strategy']],
  },
  g7: {
    hero: { question: 'A block has a mass of 30 g and a volume of 40 cm^3. Will it float in water?', lines: ['density = mass ÷ volume', 'density = 40 ÷ 30', 'density = 1.33 g/cm^3', 'More than 1, so it sinks.'], wrong: 1, note: ['Mass goes first: 30 ÷ 40.', 'A slip. Your rule was right.'] },
    slip: ['2.5 L =', '250 mL', 'One litre is 1000 mL, so it’s 2500 mL.'],
    gap: ['Heated particles', 'get bigger', 'They stay the same size. They move faster and spread out.'],
    find: {
      ask: '20 g of salt dissolves in 100 g of water. What is the mass of the solution?', wrong: 2,
      lines: [
        ['salt 20 g, water 100 g', COPIED],
        ['The salt dissolves.', 'True. You can’t see it any more. Keep looking.'],
        ['So the salt adds no mass.', 'That’s the one. The salt is still there, so its mass is too. The solution is 120 g.'],
        ['mass = 100 g', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'density', right: 'density = 30 ÷ 40 = 0.75 g/cm^3', setup: 'mass 60 g, volume 20 cm^3',
      before: 'density =', after: 'g/cm^3', label: 'Density', answers: ['3', '3.0'],
      yes: 'Yes. 60 ÷ 20 = 3, so it sinks in water.', notYet: 'Not yet. Which comes first, the mass or the volume?',
      own: 'mass 45 g, volume 50 cm^3. Float or sink?', ownAnswer: '45 ÷ 50 = 0.9, so it floats.',
    },
    hints: {
      ask: 'Is orange juice with pulp a solution?',
      steps: ['What do you see if you let it sit for an hour?', 'Is it the same all the way through?', 'What is true of every solution?', 'Check yourself: did you say what you saw and what it means?'],
    },
    tests: [['Particle theory', 69, 'Concepts'], ['Pure substances', 77, 'Concepts'], ['Density', 73, 'Calculation'], ['Solutions', 70, 'Concepts'], ['Lab report', 80, 'Communication']],
  },
  g9: {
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
};
