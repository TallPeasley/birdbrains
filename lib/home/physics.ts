import { FOLLOWS, type Samples } from './types';

export const physics: Samples = {
  k3: {
    hero: { question: 'Why does a rolling ball stop on grass?', lines: ['I push the ball and it rolls.', 'The ball gets tired.', 'So it slows down.', 'Then it stops.'], wrong: 1, note: ['The grass rubs on it.', 'A real gap: friction.'] },
    slip: ['To open a drawer you', 'push', 'You pull a drawer open.'],
    gap: ['Heavy things', 'always sink', 'A big log floats and a small stone sinks. Weight isn’t the whole story.'],
    find: {
      ask: 'How is a shadow made?', wrong: 2,
      lines: [
        ['The lamp gives off light.', 'That’s right. Keep looking.'],
        ['I stand in front of the lamp.', 'Good. Something has to be in the way. Keep looking.'],
        ['Dark comes out of my body.', 'That’s the one. Your body blocks the light. A shadow is where the light can’t reach.'],
        ['The dark lands on the wall.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'pushes and pulls', right: 'The grass rubs on the ball and slows it.', setup: 'Ice is smoother than grass.',
      before: 'Ice rubs', after: 'than grass.', label: 'More or less', answers: ['less'],
      yes: 'Yes. Less rubbing, so the ball rolls farther.', notYet: 'Not yet. Write more or less. Which one is smoother?',
      own: 'Does a toy car stop sooner on carpet or on tile?', ownAnswer: 'On carpet. Carpet rubs more.',
    },
    hints: {
      ask: 'How can you make a toy car roll farther?',
      steps: ['What makes the car start to move?', 'What could you change about the ramp?', 'What is the floor doing to the wheels?', 'Check yourself: can you try it and measure?'],
    },
    tests: [['Pushes and pulls', 78, 'Concepts'], ['Magnets', 83, 'Procedure'], ['Light, shadow', 70, 'Concepts'], ['Sound', 80, 'Communication'], ['Sink or float', 67, 'Concepts']],
  },
  g4: {
    hero: { question: 'One wire joins a battery to a bulb. Will the bulb light?', lines: ['The battery has energy.', 'The wire goes to the bulb.', 'One wire is enough.', 'So the bulb lights up.'], wrong: 2, note: ['It needs a path back too.', 'A real gap: closed circuits.'] },
    slip: ['A seesaw is a', 'pulley', 'A seesaw is a lever. It turns on a pivot.'],
    gap: ['A blanket', 'makes heat', 'It keeps in the heat your body makes.'],
    find: {
      ask: 'You see lightning, then hear thunder. Why?', wrong: 2,
      lines: [
        ['They happen at the same moment.', 'That’s right. Keep looking.'],
        ['The light reaches me almost at once.', 'Right. Light is very fast. Keep looking.'],
        ['Sound is faster than light.', 'That’s the one. Sound is much slower, so the thunder gets to you later.'],
        ['So the sound gets here first.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'circuits', right: 'A second wire has to go back to the battery.', setup: 'You open a switch in a working circuit.',
      before: 'The bulb is now', after: '', label: 'On or off', answers: ['off'],
      yes: 'Yes. An open switch breaks the path.', notYet: 'Not yet. Write on or off. Is the path still complete?',
      own: 'Two bulbs share one loop. You take one out. What happens?', ownAnswer: 'The other goes off. The loop is broken.',
    },
    hints: {
      ask: 'Why is it easier to push a box up a ramp than to lift it?',
      steps: ['Where does the box end up each way?', 'Which way has the longer path?', 'What happens to the push you need when the path is longer?', 'Check yourself: did you talk about force and distance?'],
    },
    tests: [['Circuits', 66, 'Concepts'], ['Light', 79, 'Concepts'], ['Sound', 81, 'Communication'], ['Machines', 72, 'Strategy'], ['Forces', 74, 'Concepts']],
  },
  g7: {
    hero: { question: 'Ana bikes 12 km in 1 hour, then 6 km in 2 hours. What is her average speed?', lines: ['12 ÷ 1 = 12 km/h', '6 ÷ 2 = 3 km/h', '(12 + 3) ÷ 2', '= 7.5 km/h'], wrong: 2, note: ['Use the total km and total hours.', 'A real gap: average speed.'] },
    slip: ['150 m ÷ 30 s =', '50 m/s', '150 ÷ 30 is 5.'],
    gap: ['Mass and weight', 'are the same', 'Mass is how much matter there is. Weight is gravity’s pull on it.'],
    find: {
      ask: 'You lift a 20 N bag 3 m, then hold it still for 5 s. How much work do you do on it?', wrong: 1,
      lines: [
        ['lifting: 20 × 3 = 60 J', 'Force times distance. That’s right. Keep looking.'],
        ['holding: 20 × 5 = 100 J', 'That’s the one. Work needs distance, and the bag isn’t moving. Holding it adds 0 J, so the answer is 60 J.'],
        ['60 + 100', FOLLOWS],
        ['work = 160 J', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'average speed', right: '18 km ÷ 3 h = 6 km/h', setup: '10 km in 1 h, then 20 km in 2 h',
      before: '30 km ÷', after: 'h = 10 km/h', label: 'Total hours', answers: ['3', 'three'],
      yes: 'Yes. All of the distance over all of the time.', notYet: 'Not yet. How long did the whole trip take?',
      own: '4 km in 1 h, then 2 km in 2 h', ownAnswer: '6 ÷ 3 = 2 km/h',
    },
    hints: {
      ask: 'Why does a metal spoon feel colder than a wooden one from the same drawer?',
      steps: ['Both sat in the same drawer. Are they at different temperatures?', 'Which one takes heat from your hand faster?', 'So what is your hand really feeling?', 'Check yourself: did you say where the heat goes?'],
    },
    tests: [['Speed', 68, 'Strategy'], ['Forces', 74, 'Concepts'], ['Heat', 71, 'Concepts'], ['Work, energy', 65, 'Concepts'], ['Levers', 79, 'Calculation']],
  },
  g9: {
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
};
