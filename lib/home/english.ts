import type { Samples } from './types';

/** English is grammar, paragraphs and essays. */
export const english: Samples = {
  k3: {
    hero: { question: 'Write about your pet.', lines: ['My dog is named Max.', 'He likes to run.', 'max ate my sock', 'It was funny.'], wrong: 2, note: ['Add a capital M and a period.', 'A slip. Line 1 was right.'] },
    slip: ['Yesterday I', 'goed home', 'The past of go is went.'],
    gap: ['I like pizza', 'because I like it', 'Give a reason. What do you like about it?'],
    find: {
      ask: 'Check this story about a snow day.', wrong: 2,
      lines: [
        ['We woke up and saw snow.', 'A full sentence. Keep looking.'],
        ['Dad made hot chocolate.', 'It says who and what they did. Keep looking.'],
        ['After we went outside.', 'That’s the one. It stops too soon. What happened after? After we went outside, we made a fort.'],
        ['Then we built a snowman.', 'A full sentence. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'capitals and periods', right: 'Max ate my sock.', setup: 'my cat is named luna',
      before: 'This needs', after: 'capital letters.', label: 'How many capitals', answers: ['2', 'two'],
      yes: 'Yes. My starts the sentence and Luna is a name.', notYet: 'Not yet. Check the first word and the name.',
      own: 'Fix this: we saw sam at the park', ownAnswer: 'We saw Sam at the park.',
    },
    hints: {
      ask: 'Write three sentences about your best day.',
      steps: ['Where were you?', 'What happened first?', 'How did you feel at the end?', 'Check yourself: does each sentence start with a capital and end with a period?'],
    },
    tests: [['Spelling', 84, 'Procedure'], ['Sentences', 70, 'Procedure'], ['My weekend', 75, 'Communication'], ['Reading', 82, 'Concepts'], ['Capitals', 68, 'Procedure']],
  },
  g4: {
    hero: { question: 'Write a paragraph: should your class get a pet?', lines: ['Our class should get a hamster.', 'Hamsters are small and quiet.', 'We can clean there cage on Fridays.', 'It would teach us to care for others.'], wrong: 2, note: ['The cage is theirs: their cage.', 'A slip: there and their.'] },
    slip: ['The dogs', 'barks all night', 'Dogs bark. The verb has to match.'],
    gap: ['It’s about a boy, so', 'that’s the theme', 'That’s the topic. The theme is what the story says about it.'],
    find: {
      ask: 'Check this paragraph about recycling.', wrong: 2,
      lines: [
        ['Our school should recycle more.', 'A clear opinion to start with. Keep looking.'],
        ['We throw out a lot of paper.', 'A good reason. Keep looking.'],
        ['My favourite colour is green.', 'That’s the one. It isn’t about recycling, so it doesn’t belong here.'],
        ['Bins in each room would help.', 'An idea that fits. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'there, their, they’re', right: 'We can clean their cage on Fridays.', setup: 'Choose there, their or they’re.',
      before: 'The twins left', after: 'boots outside.', label: 'There, their or they’re', answers: ['their'],
      yes: 'Yes. The boots belong to them.', notYet: 'Not yet. Which word shows the boots belong to them?',
      own: 'Fix this: Their going to the game.', ownAnswer: 'They’re going to the game.',
    },
    hints: {
      ask: 'Start an opinion paragraph: should kids have a bedtime?',
      steps: ['Do you say yes or no?', 'What is your best reason?', 'Put both in one sentence.', 'Check yourself: would a reader know your side right away?'],
    },
    tests: [['Opinion writing', 72, 'Communication'], ['Homophones', 66, 'Procedure'], ['Novel chapter', 81, 'Concepts'], ['Commas', 70, 'Procedure'], ['Short story', 77, 'Strategy']],
  },
  g7: {
    hero: { question: 'Write a paragraph: should phones be banned in class?', lines: ['Phones should stay in lockers.', 'They pull attention from the lesson.', 'One phone buzzes, everyone looks.', 'Without them, students can focus.'], wrong: 2, note: ['Two sentences, only a comma.', 'A real gap: comma splices.'] },
    slip: ['The dog wagged', 'it’s tail', 'It’s means it is. Here you need its.'],
    gap: ['The metaphor is there', 'to sound good', 'Say what it makes the reader see or feel.'],
    find: {
      ask: 'Check this paragraph about a character.', wrong: 3,
      lines: [
        ['Mara changes by the end of the story.', 'A clear point to start with. Keep looking.'],
        ['At first she hides from her friends.', 'Evidence of how she starts out. Keep looking.'],
        ['Later she tells them the truth.', 'Evidence that she is different now. Keep looking.'],
        ['So Mara never changes.', 'That’s the one. It goes against the first sentence. The evidence shows that she does change.'],
      ],
    },
    sheet: {
      topic: 'comma splices', right: 'When one phone buzzes, everyone looks.', setup: 'It was raining, we stayed inside.',
      before: 'It was raining,', after: 'we stayed inside.', label: 'Joining word', answers: ['so', 'and'],
      yes: 'Yes. Now a joining word links the two sentences.', notYet: 'Not yet. Which small word shows that the rain was the reason?',
      own: 'Fix this: The bell rang, we ran out.', ownAnswer: 'The bell rang, and we ran out.',
    },
    hints: {
      ask: 'Write a paragraph: what does the title of your novel mean?',
      steps: ['Where do the title’s words show up in the book?', 'What is happening in that scene?', 'What else could the words mean?', 'Check yourself: did you quote the book at least once?'],
    },
    tests: [['Paragraphs', 69, 'Procedure'], ['Metaphors', 74, 'Concepts'], ['Grammar quiz', 65, 'Procedure'], ['Novel study', 80, 'Communication'], ['Speech', 83, 'Strategy']],
  },
  g9: {
    hero: { question: 'Essay: is Macbeth to blame for his own fall?', lines: ['Macbeth chooses his own fall.', 'The witches never tell him to kill.', 'He has “vaulting ambition”.', 'So he is to blame, not fate.'], wrong: 2, note: ['What does this quote show?', 'A real gap: explaining evidence.'] },
    slip: ['Each of the essays', 'are graded', 'Each means one at a time, so it’s is graded.'],
    gap: ['The quote says it, so', 'it’s proven', 'A quote needs a sentence that explains how it helps your point.'],
    find: {
      ask: 'Check this introduction to an essay.', wrong: 2,
      lines: [
        ['In Macbeth, guilt does more harm than war.', 'A clear thesis that someone could argue with. Keep looking.'],
        ['Macbeth can’t sleep after the murder.', 'Evidence that fits the thesis. Keep looking.'],
        ['Walking at night, the guilt is clear.', 'That’s the one. Guilt isn’t the one walking. Write: Walking at night, Lady Macbeth shows her guilt.'],
        ['By the end, guilt has broken them both.', 'It ties back to the thesis. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'explaining evidence', right: 'He admits that only “vaulting ambition” drives him, so the choice is his.', setup: 'Evidence: Macbeth sees a dagger that isn’t there.',
      before: 'This shows that his', after: 'is already troubled.', label: 'Missing word', answers: ['mind', 'conscience'],
      yes: 'Yes. Now the reader knows why the dagger matters.', notYet: 'Not yet. Which part of him would see things that aren’t there?',
      own: 'Explain this evidence: Lady Macbeth washes her hands in her sleep.', ownAnswer: 'She can’t get rid of her guilt, even asleep.',
    },
    hints: {
      ask: 'What does the storm in the last chapter tell us about the hero?',
      steps: ['What happens right before the storm starts?', 'Which words make the storm feel angry or sad?', 'When does the hero feel the same way?', 'Check yourself: does your answer quote one exact word?'],
    },
    tests: [['Poetry response', 72, 'Concepts'], ['Macbeth essay', 68, 'Communication'], ['Grammar quiz', 86, 'Procedure'], ['Opinion essay', 74, 'Communication'], ['Novel essay', 71, 'Communication']],
  },
};
