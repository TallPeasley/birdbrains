import { COPIED, FOLLOWS, type Samples } from './types';

export const math: Samples = {
  k3: {
    hero: { question: 'Add 37 and 25.', lines: ['37 + 25', '30 + 20 = 50', '7 + 5 = 12', '50 + 2 = 52'], wrong: 3, note: ['12 is 1 ten and 2 ones.', 'A real gap: regrouping.'] },
    slip: ['6 + 7 =', '12', '6 + 7 is 13.'],
    gap: ['52 − 38 =', '26', 'You can’t flip 2 − 8 into 8 − 2. Trade a ten first. The answer is 14.'],
    find: {
      ask: 'Sam has 4 bags with 5 apples in each. How many apples?', wrong: 1,
      lines: [
        ['4 bags, 5 in each', 'That’s what the question says. Keep looking.'],
        ['4 + 5', 'That’s the one. Every bag has 5, so it’s 5 + 5 + 5 + 5. The answer is 20.'],
        ['= 9', FOLLOWS],
        ['Sam has 9 apples.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'regrouping', right: '50 + 12 = 62', setup: '46 + 38: 40 + 30 = 70 and 6 + 8 = 14',
      before: '70 + 14 =', after: '', label: 'Total', answers: ['84'],
      yes: 'Yes. 14 is one more ten and 4 ones.', notYet: 'Not yet. How many tens are in 14?',
      own: '58 + 27', ownAnswer: '70 + 15 = 85',
    },
    hints: {
      ask: 'Mia has 3 quarters and 2 dimes. How many cents does she have?',
      steps: ['How many cents is one quarter?', 'Count up the quarters first. Where do you land?', 'Now count on by tens for the dimes.', 'Check yourself: is it a bit less than a dollar?'],
    },
    tests: [['Adding to 100', 72, 'Concepts'], ['Subtracting', 65, 'Concepts'], ['Telling time', 84, 'Procedure'], ['Shapes', 90, 'Communication'], ['Money', 78, 'Concepts']],
  },
  g4: {
    hero: { question: 'Add 2/3 and 1/4.', lines: ['2/3 + 1/4', 'Use twelfths: 12 ÷ 3 = 4', '2/3 = 2/12', '2/12 + 3/12 = 5/12'], wrong: 2, note: ['Multiply the top by 4 too.', 'A real gap: equal fractions.'] },
    slip: ['9 × 6 =', '56', '9 × 6 is 54.'],
    gap: ['0.35 >', '0.4', '0.4 is 40 hundredths, so it’s bigger than 0.35.'],
    find: {
      ask: 'What is the area of a 6 cm by 4 cm rectangle?', wrong: 1,
      lines: [
        ['length 6 cm, width 4 cm', COPIED],
        ['6 + 4 + 6 + 4', 'That’s the one. Adding the sides gives the perimeter. The area is 6 × 4 = 24 cm^2.'],
        ['= 20', FOLLOWS],
        ['Area = 20 cm^2', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'adding fractions', right: '2/3 = 8/12', setup: '3/4 + 1/6, in twelfths',
      before: '3/4 =', after: '/ 12', label: 'Top number', answers: ['9'],
      yes: 'Yes. 4 × 3 = 12, so 3 × 3 = 9.', notYet: 'Not yet. What was the 4 multiplied by to make 12?',
      own: '1/2 + 2/5', ownAnswer: '5/10 + 4/10 = 9/10',
    },
    hints: {
      ask: 'A class of 28 goes on a trip. Each van holds 6. How many vans do they need?',
      steps: ['What are you splitting up, and into groups of what size?', 'How many vans can you fill?', 'Is anyone left without a seat?', 'Check yourself: do your vans have at least 28 seats?'],
    },
    tests: [['Fractions', 64, 'Concepts'], ['Long division', 71, 'Procedure'], ['Area, perimeter', 69, 'Concepts'], ['Decimals', 75, 'Concepts'], ['Graphs', 88, 'Communication']],
  },
  g7: {
    hero: { question: 'An $80 jacket is 25% off, then 13% tax is added. What do you pay?', lines: ['25% of 80 = 20', '80 − 20 = 60', '13% of 80 = 10.40', '60 + 10.40 = $70.40'], wrong: 2, note: ['Tax goes on the sale price.', 'A real gap: percent of what?'] },
    slip: ['15% of 60 =', '8', '10% is 6 and 5% is 3, so it’s 9.'],
    gap: ['2 : 3 =', '4 : 5', 'Adding 2 to both sides changes the ratio. Multiply both instead: 4 : 6.'],
    find: {
      ask: 'Solve 5x − 7 = 18.', wrong: 1,
      lines: [
        ['5x − 7 = 18', COPIED],
        ['5x = 18 − 7', 'That’s the one. Add 7 to both sides to undo the −7. 5x = 25, so x = 5.'],
        ['5x = 11', FOLLOWS],
        ['x = 2.2', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'percents', right: '13% of 60 = 7.80', setup: 'A $50 game is 20% off, then 10% tax is added.',
      before: '10% of', after: '= 4', label: 'Sale price', answers: ['40', '$40'],
      yes: 'Yes. The sale price is $40, so you pay $44.', notYet: 'Not yet. What does the game cost after 20% off?',
      own: 'A $120 helmet is 50% off, then 5% tax is added.', ownAnswer: '60 + 3 = $63',
    },
    hints: {
      ask: 'A small pool is 3/5 full. It has 240 L in it. How much does it hold?',
      steps: ['Draw a bar with five equal parts. How many are full?', 'Those full parts hold 240 L. What does one part hold?', 'How many parts make the whole pool?', 'Check yourself: 3/5 of your answer should be 240.'],
    },
    tests: [['Integers', 83, 'Calculation'], ['Ratios', 67, 'Concepts'], ['Percents', 70, 'Concepts'], ['Equations', 74, 'Procedure'], ['Circles', 78, 'Strategy']],
  },
  g9: {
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
};
