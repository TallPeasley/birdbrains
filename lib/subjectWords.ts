// How results are worded for each kind of subject. Maths is worked in steps, science in
// lines, and English and history in sentences.
export type SubjectFamily = 'math' | 'science' | 'writing';

/** Gradings made before other subjects existed have no subject: they are maths. */
export function subjectFamily(subject: string | null | undefined): SubjectFamily {
  if (!subject || subject === 'math') return 'math';
  return subject === 'english' || subject === 'history_geography' ? 'writing' : 'science';
}

interface Words {
  one: string;
  many: string;
  intro: string;
  passes: string;
  fails: string;
  finalTitle: string;
  yours: string;
  key: string;
  keyToggle: string;
  keyTitle: string;
  looked: string;
  final: string;
  check: string;
}

export const RESULT_WORDS: Record<SubjectFamily, Words> = {
  math: {
    one: 'step', many: 'steps',
    intro: 'We check every step, then put your final answer back into the question to see if it works.',
    passes: 'Answer checks out', fails: 'Answer doesn’t check out',
    finalTitle: 'Does your final answer work?', yours: 'Your conclusion', key: 'Answer key',
    keyToggle: 'Answer key and the steps we looked for', keyTitle: 'Answer key', looked: 'Steps we looked for', final: 'Final answer', check: 'Verification',
  },
  science: {
    one: 'line', many: 'lines',
    intro: 'We check every line, then check your answer against the question and the data it gives.',
    passes: 'Answer checks out', fails: 'Answer needs work',
    finalTitle: 'Does your answer hold up?', yours: 'Your answer', key: 'Expected answer',
    keyToggle: 'Expected answer and the points we looked for', keyTitle: 'Expected answer', looked: 'Points we looked for', final: 'Full answer', check: 'How we know',
  },
  writing: {
    one: 'sentence', many: 'sentences',
    intro: 'We read every sentence, then check that the whole response answers the question and backs it up.',
    passes: 'Answers the question', fails: 'Needs more to answer the question',
    finalTitle: 'Does your response answer the question?', yours: 'Your main point', key: 'What a strong response needs',
    keyToggle: 'What a strong response needs', keyTitle: 'What a strong response needs', looked: 'What we looked for', final: 'In short', check: 'Why',
  },
};
