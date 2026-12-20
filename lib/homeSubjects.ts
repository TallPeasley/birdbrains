/**
 * Everything the home page shows for each notebook, at each grade level. All of it is sample work.
 * `live` marks the subjects Quark accepts uploads for: keep it in step with the Subjects page and
 * gradable_subjects in curricula.json.
 */
import { biology } from './home/biology';
import { chemistry } from './home/chemistry';
import { english } from './home/english';
import { history } from './home/history';
import { math } from './home/math';
import { physics } from './home/physics';
import type { Samples } from './home/types';

export { LEVELS, type LevelId, type Sample } from './home/types';

export type HomeSubject = { id: string; name: string; live?: boolean; /** What Quark mainly checks for. Short: it has to fit on page 2 of the notebook. */ looksFor: string; covers: string; levels: Samples };

export const HOME_SUBJECTS: HomeSubject[] = [
  { id: 'math', name: 'Math', live: true, levels: math, looksFor: 'signs and steps', covers: 'Number sense, fractions and ratios, algebra, geometry, functions, statistics and calculus' },
  { id: 'chemistry', name: 'Chemistry', levels: chemistry, looksFor: 'units and ratios', covers: 'Matter, atoms and bonding, reactions, the mole, stoichiometry and equilibrium' },
  { id: 'physics', name: 'Physics', levels: physics, looksFor: 'the right formula', covers: 'Forces and motion, energy, electricity and magnetism, waves and light' },
  { id: 'biology', name: 'Biology', levels: biology, looksFor: 'cause and effect', covers: 'Cells, genetics, ecology, evolution and body systems' },
  { id: 'history', name: 'History', levels: history, looksFor: 'claims with proof', covers: 'Essays and paragraphs, thinking with sources, building an argument and recalling the key facts' },
  { id: 'english', name: 'English', levels: english, looksFor: 'clear writing', covers: 'Grammar, paragraphs, essays, reading and using evidence' },
];
