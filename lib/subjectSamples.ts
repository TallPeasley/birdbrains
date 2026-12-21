// One common mistake per pillar for each subject, read from the same code lists the
// grader uses (backend/birdbrains/error_codes.json for math, subjects/*.json for the rest).
// Used on the Subjects page; imported by server components only, so the JSON stays out of
// the browser bundle.
import math from '@/backend/birdbrains/error_codes.json';
import biology from '@/backend/birdbrains/subjects/biology.json';
import chemistry from '@/backend/birdbrains/subjects/chemistry.json';
import physics from '@/backend/birdbrains/subjects/physics.json';
import earth from '@/backend/birdbrains/subjects/earth_science.json';
import english from '@/backend/birdbrains/subjects/english.json';
import history from '@/backend/birdbrains/subjects/history_geography.json';
import type { PillarCategory } from '@/types/birdBrains';
import { PILLAR_ORDER, pillarFor } from '@/lib/pillars';

type Code = { pillar: string; plain_name?: string; student_help?: string };

export interface SubjectSample {
  id: string;
  name: string;
  /** How many named mistakes sit behind the six pillars. */
  codeCount: number;
  perPillar: { pillar: PillarCategory; /** The pillar's name in this subject. */ kind: string; mistake: string; help: string }[];
}

/** `id` is the paper colour used on the site; `subject` is the grader's own id where it differs. */
const LISTS: [id: string, name: string, codes: Code[], subject?: string][] = [
  ['math', 'Math', (math as { codes: Code[] }).codes],
  ['biology', 'Biology', (biology as { codes: Code[] }).codes],
  ['chemistry', 'Chemistry', (chemistry as { codes: Code[] }).codes],
  ['physics', 'Physics', (physics as { codes: Code[] }).codes],
  ['earth', 'Earth & space science', (earth as { codes: Code[] }).codes],
  ['english', 'English', (english as { codes: Code[] }).codes],
  ['history', 'History, geography & civics', (history as { codes: Code[] }).codes, 'history_geography'],
];

// Many codes (like "Left blank") are shared by every subject. To show what makes each
// subject different, prefer a mistake whose name appears in only one subject's list.
const seenIn = new Map<string, number>();
for (const [, , codes] of LISTS) {
  for (const n of new Set(codes.map((c) => c.plain_name).filter(Boolean) as string[])) seenIn.set(n, (seenIn.get(n) ?? 0) + 1);
}

function build([id, name, codes, subject = id]: (typeof LISTS)[number]): SubjectSample {
  return {
    id,
    name,
    codeCount: codes.length,
    perPillar: PILLAR_ORDER.map((p) => {
      const inPillar = codes.filter((x) => x.pillar === p && x.plain_name);
      const c = inPillar.find((x) => seenIn.get(x.plain_name!) === 1) ?? inPillar[0];
      return { pillar: p, kind: pillarFor(p, subject).short, mistake: c?.plain_name ?? '', help: c?.student_help ?? '' };
    }),
  };
}

export const SUBJECT_SAMPLES: SubjectSample[] = LISTS.map(build);
