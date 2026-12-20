import { FOLLOWS, type Samples } from './types';

/** History is written answers: paragraphs and essays, marked for evidence, explanation and grammar. */
export const history: Samples = {
  k3: {
    hero: { question: 'Write about how your family came to live here.', lines: ['Nana came to Canada in 1968.', 'Then she get a job in a bakery.', 'She saved up for a house.', 'We still live near it.'], wrong: 1, note: ['It already happened: she got.', 'A slip: past tense.'] },
    slip: ['Long ago people', 'rided horses', 'The past of ride is rode.'],
    gap: ['It’s in a story, so', 'it happened', 'Some stories are made up. Ask how the writer knows.'],
    find: {
      ask: 'What was school like 100 years ago?', wrong: 2,
      lines: [
        ['Many country schools had one room.', 'That’s true. Keep looking.'],
        ['All the grades sat together.', 'That’s what having one room meant. Keep looking.'],
        ['The kids looked things up on tablets.', 'That’s the one. Tablets came much later. They used books and slates.'],
        ['So they typed their homework.', FOLLOWS],
      ],
    },
    sheet: {
      topic: 'writing in the past', right: 'Then she got a job in a bakery.', setup: 'Use the word build.',
      before: 'Last year Papa', after: 'our porch.', label: 'Past tense of build', answers: ['built'],
      yes: 'Yes. Built is the past of build.', notYet: 'Not yet. It already happened. What is the past of build?',
      own: 'Fix this: We go to the museum last week.', ownAnswer: 'We went to the museum last week.',
    },
    hints: {
      ask: 'Write about something your family has done for a long time.',
      steps: ['What is it, and who started it?', 'When do you do it?', 'What is different about it now?', 'Check yourself: are the old parts written in the past tense?'],
    },
    tests: [['My family', 80, 'Procedure'], ['Long ago, now', 74, 'Concepts'], ['My community', 88, 'Communication'], ['Maps', 77, 'Strategy'], ['Writing: Nana', 72, 'Procedure']],
  },
  g4: {
    hero: { question: 'Write a paragraph: why did people settle beside rivers?', lines: ['People settled by rivers for good reasons.', 'Rivers gave them water and fish.', 'Rivers are nice to look at.', 'They could also travel by canoe.'], wrong: 2, note: ['Does this help your point?', 'A real gap: choosing evidence.'] },
    slip: ['The settlers', 'was cold', 'More than one settler, so it’s were cold.'],
    gap: ['Europeans', 'discovered Canada', 'Indigenous peoples had already lived here for thousands of years.'],
    find: {
      ask: 'Check this paragraph about the fur trade.', wrong: 2,
      lines: [
        ['People brought furs to trading posts.', 'A clear first sentence. Keep looking.'],
        ['They traded them for tools and cloth.', 'A good detail. Keep looking.'],
        ['Because beaver hats were popular.', 'That’s the one. It isn’t a full sentence. Write: Furs sold well because beaver hats were popular.'],
        ['The trade changed many lives.', 'A full sentence that ends the paragraph. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'choosing evidence', right: 'Farmers used the rich soil beside the river.', setup: 'A: Boats carried goods. B: The water was cold.',
      before: 'To show that rivers helped trade, use', after: '', label: 'A or B', answers: ['a'],
      yes: 'Yes. Boats carrying goods shows trade.', notYet: 'Not yet. Write A or B. Which one is about trade?',
      own: 'Give one reason to build a fort on a hill.', ownAnswer: 'Guards could see people coming from far away.',
    },
    hints: {
      ask: 'Write a paragraph about daily life in New France.',
      steps: ['Pick one part: food, work or home. Which one?', 'Write one sentence that makes your main point.', 'Which two facts back it up?', 'Check yourself: does every sentence help your point?'],
    },
    tests: [['Early societies', 81, 'Concepts'], ['New France', 73, 'Communication'], ['Fur trade', 68, 'Communication'], ['Government', 76, 'Concepts'], ['Project', 70, 'Communication']],
  },
  g7: {
    hero: { question: 'Write a paragraph: what led to Confederation in 1867?', lines: ['Britain wanted to spend less on defence.', 'The colonies feared an American attack.', 'People also wanted a railway.', 'So joining together made sense.'], wrong: 2, note: ['How did that lead to joining?', 'A real gap: explaining a cause.'] },
    slip: ['Confederation was in', '1876', 'It was 1867. Two digits got swapped.'],
    gap: ['It came first, so', 'it was the cause', 'Coming first isn’t enough. Show how one led to the other.'],
    find: {
      ask: 'Check this paragraph about the Acadians.', wrong: 2,
      lines: [
        ['In 1755 the British began to deport the Acadians.', 'The date is right. Keep looking.'],
        ['The Acadians had refused to swear full loyalty.', 'That’s the reason the British gave. Keep looking.'],
        ['Families were split up, many lost their farms.', 'That’s the one. A comma can’t join two sentences by itself. Write: Families were split up, and many lost their farms.'],
        ['Some came back years later.', 'True, and it ends the paragraph well. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'explaining a cause', right: 'Together, the colonies could pay for a railway to link them.', setup: 'Cause: Canada wanted settlers to farm the Prairies.',
      before: 'Effect: it gave out cheap', after: 'to farmers.', label: 'Missing word', answers: ['land', 'farmland'],
      yes: 'Yes. Now the cause explains the effect.', notYet: 'Not yet. What would a new farmer need most?',
      own: 'Give one effect: the potato crop failed in Ireland in the 1840s.', ownAnswer: 'People were starving, so many left for Canada.',
    },
    hints: {
      ask: 'Write a paragraph: did the Red River Resistance succeed?',
      steps: ['What did Louis Riel and the Métis want?', 'What did the Manitoba Act promise them in 1870?', 'What happened to many Métis families after that?', 'Check yourself: does your first sentence answer the question?'],
    },
    tests: [['New France', 78, 'Strategy'], ['Confederation', 69, 'Communication'], ['War of 1812', 82, 'Procedure'], ['Red River', 71, 'Communication'], ['Source analysis', 66, 'Concepts']],
  },
  g9: {
    hero: { question: 'Essay: was Vimy Ridge a turning point for Canada?', lines: ['Vimy changed how Canadians saw themselves.', 'All four divisions fought together there.', 'Many soldiers were at the battle.', 'This shows a new national identity.'], wrong: 2, note: ['How does this prove your claim?', 'A real gap: using evidence.'] },
    slip: ['Canada entered WWII in', '1938', 'Canada declared war in September 1939.'],
    gap: ['The source is old, so', 'it’s true', 'Ask who made it, when and why.'],
    find: {
      ask: 'Check this paragraph about conscription.', wrong: 2,
      lines: [
        ['Conscription divided Canada in 1917.', 'A clear claim to start with. Keep looking.'],
        ['Many French Canadians opposed it.', 'Accurate evidence that fits the claim. Keep looking.'],
        ['Which shows how split the country was.', 'That’s the one. It’s a fragment, not a full sentence. Write: This shows how split the country was.'],
        ['The 1917 election made the split worse.', 'A full sentence with new evidence. Keep looking.'],
      ],
    },
    sheet: {
      topic: 'using evidence', right: 'Newspapers at home called it a Canadian victory.', setup: 'Claim: the war changed women’s place in Canada.',
      before: 'Evidence: in 1918 most women won the', after: 'in federal elections.', label: 'Missing word', answers: ['vote', 'right to vote'],
      yes: 'Yes. That evidence backs the claim.', notYet: 'Not yet. What do people do in an election?',
      own: 'Explain this evidence: women ran farms and factories during the war.', ownAnswer: 'It showed they could do the jobs men had done.',
    },
    hints: {
      ask: 'Write a thesis: why did Newfoundland join Canada in 1949?',
      steps: ['Who was running Newfoundland in the years before?', 'What did people hope Canada would offer them?', 'Put your two best reasons in one sentence.', 'Check yourself: could someone disagree with your thesis?'],
    },
    tests: [['Confederation', 82, 'Procedure'], ['Vimy essay', 74, 'Communication'], ['The 1930s', 78, 'Concepts'], ['Source analysis', 67, 'Communication'], ['Exam essay', 70, 'Communication']],
  },
};
