import { FOLLOWS, type Samples } from './types';

export const biology: Samples = {
  k3: {
    hero: { question: 'What does a plant need to grow?', lines: ['Plants need water.', 'Plants need light.', 'Plants eat soil.', 'So I give it more soil.'], wrong: 2, note: ['Plants make their own food.', 'Soil gives water and minerals.'] },
    slip: ['A spider has', '6 legs', 'Spiders have 8. Insects have 6.'],
    gap: ['A whale is a', 'fish', 'It breathes air and feeds milk to its babies. It’s a mammal.'],
    find: {
      ask: 'Is a candle flame alive?', wrong: 2,
      lines: [
        ['A flame moves and gets bigger.', 'That’s true. Keep looking.'],
        ['Living things grow too.', 'That’s true. Keep looking.'],
        ['So anything that moves is alive.', 'That’s the one. Cars move and clouds grow, and they aren’t alive. A flame isn’t either.'],
        ['The flame is alive.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'what plants need', right: 'Plants use light, water and air to make food.', setup: 'A plant sits in a dark cupboard for a month.',
      before: 'It is missing', after: '', label: 'What is missing', answers: ['light', 'sun', 'sunlight', 'the sun'],
      yes: 'Yes. Without light it can’t make its food.', notYet: 'Not yet. What does a plant get at a window?',
      own: 'Can a plant grow in water with no soil?', ownAnswer: 'Yes, if it gets light, air and a few minerals.',
    },
    hints: {
      ask: 'Why do some birds fly south in the fall?',
      steps: ['What happens to the weather here in winter?', 'What do those birds eat?', 'Can they find that food in the snow?', 'Check yourself: did you say what the birds need?'],
    },
    tests: [['Living things', 71, 'Concepts'], ['Plants', 68, 'Concepts'], ['Animal groups', 76, 'Concepts'], ['Five senses', 90, 'Communication'], ['Seasons', 82, 'Communication']],
  },
  g4: {
    hero: { question: 'All the frogs leave a pond. What happens to the insects?', lines: ['Frogs eat insects.', 'Herons eat frogs.', 'With no frogs, insects can’t eat.', 'So there are fewer insects.'], wrong: 2, note: ['Frogs eat them, not feed them.', 'Fewer frogs means more insects.'] },
    slip: ['The heart pumps', 'air', 'The heart pumps blood. The lungs move air.'],
    gap: ['Bacteria are', 'all bad', 'Most do you no harm, and some help you digest food.'],
    find: {
      ask: 'Draw the food chain for grass, a rabbit and a fox.', wrong: 2,
      lines: [
        ['The rabbit eats the grass.', 'That’s right. Keep looking.'],
        ['The fox eats the rabbit.', 'That’s right. Keep looking.'],
        ['fox → rabbit → grass', 'That’s the one. The arrows show where the energy goes, so it’s grass → rabbit → fox.'],
        ['So the fox feeds the rabbit.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'food chains', right: 'With no frogs, fewer insects get eaten.', setup: 'Wolves eat deer. Deer eat young trees.',
      before: 'With no wolves there are', after: 'deer.', label: 'More or fewer', answers: ['more'],
      yes: 'Yes. More deer, so more young trees get eaten.', notYet: 'Not yet. Write more or fewer. What were the wolves eating?',
      own: 'All the rabbits leave a field. What happens to the grass?', ownAnswer: 'There is more of it. Fewer animals eat it.',
    },
    hints: {
      ask: 'Why do ducks have webbed feet?',
      steps: ['Where do ducks spend their time?', 'What do they use their feet for there?', 'How is a webbed foot different from a chicken’s?', 'Check yourself: did you link the shape to the job?'],
    },
    tests: [['Food chains', 66, 'Concepts'], ['Habitats', 75, 'Concepts'], ['Human body', 84, 'Communication'], ['Plants', 79, 'Procedure'], ['Biodiversity', 70, 'Concepts']],
  },
  g7: {
    hero: { question: 'A cell looks 40 mm wide at 400 times magnification. How wide is it really?', lines: ['real size = image ÷ magnification', 'real size = 40 ÷ 400', 'real size = 10 mm', 'The cell is 10 mm wide.'], wrong: 2, note: ['40 ÷ 400 is 0.1 mm.', 'Right method. Check the decimal.'] },
    slip: ['Leaves are green from', 'chlorine', 'It’s chlorophyll. Chlorine is for pools.'],
    gap: ['Bigger animals have', 'bigger cells', 'They have more cells, and most are about the same size.'],
    find: {
      ask: 'Does light help plants grow? Plan a fair test.', wrong: 2,
      lines: [
        ['I will only change the light.', 'A good plan. Keep looking.'],
        ['Plant A: window, 50 mL of water', 'That’s one half of the test. Keep looking.'],
        ['Plant B: cupboard, 10 mL of water', 'That’s the one. The water changed too. Give both plants 50 mL, so only the light is different.'],
        ['A grew more, so light helps.', 'This follows from the lines above, but the test wasn’t fair. The mistake is earlier.'],
      ],
    },
    sheet: {
      topic: 'magnification', right: 'real size = 40 ÷ 400 = 0.1 mm', setup: 'image 50 mm, magnification 100 times',
      before: 'real size =', after: 'mm', label: 'Real size', answers: ['0.5', '.5', '1/2'],
      yes: 'Yes. 50 ÷ 100 = 0.5.', notYet: 'Not yet. Divide the image size by the magnification.',
      own: 'image 30 mm, magnification 300 times', ownAnswer: '30 ÷ 300 = 0.1 mm',
    },
    hints: {
      ask: 'Why do most root cells have no chloroplasts?',
      steps: ['What do chloroplasts do?', 'What do they need to do it?', 'Is there any of that under the ground?', 'Check yourself: did you link the part to its job?'],
    },
    tests: [['Cells', 73, 'Concepts'], ['Microscope lab', 69, 'Calculation'], ['Ecosystems', 78, 'Concepts'], ['Body systems', 82, 'Communication'], ['Fair tests', 67, 'Strategy']],
  },
  g9: {
    hero: { question: 'Why does a red blood cell shrink in salt water?', lines: ['Salt water has more solute than the cell.', 'Water crosses by osmosis.', 'Water moves into the cell.', 'So the cell shrinks.'], wrong: 2, note: ['Water moves out, not in.', 'It goes toward the salt.'] },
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
};
