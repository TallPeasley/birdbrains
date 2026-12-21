import subjectData from '@/lib/generated/subjects.json';
import type { AffectState, EQAOLevel, PillarCategory } from '@/types/birdBrains';

export const PILLARS: Record<
  PillarCategory,
  /** `color` is for swatches, icons and chart fills; `ink` is the darker shade for text (4.5:1 or better on white). */
  { label: string; short: string; description: string; color: string; ink: string }
> = {
  CON: {
    label: 'Concepts',
    short: 'Concepts',
    description: 'Understanding the mathematical ideas themselves and why methods work.',
    color: '#3a6fb0',
    ink: '#1f4e8c',
  },
  STR: {
    label: 'Strategy & Setup',
    short: 'Strategy',
    description: 'Picking a method that fits and turning the question into the right equation.',
    color: '#2f9488',
    ink: '#17655c',
  },
  PRC: {
    label: 'Procedure',
    short: 'Procedure',
    description: 'Carrying out the steps of a method in the right order, without dropping any.',
    color: '#b92c19',
    ink: '#a02614',
  },
  FAC: {
    label: 'Calculation & Recall',
    short: 'Calculation',
    description: 'Doing the arithmetic accurately and recalling facts, units and formulas.',
    color: '#4a9a4f',
    ink: '#2c6b33',
  },
  COM: {
    label: 'Communication',
    short: 'Communication',
    description: 'Answering what was asked, with units, reasons and work that can be followed.',
    color: '#e0a100',
    ink: '#805300',
  },
  TST: {
    label: 'Test Habits',
    short: 'Test habits',
    description: 'Finishing questions, avoiding trap answers and checking that answers make sense.',
    color: '#64748b',
    ink: '#475569',
  },
};

const SUBJECT_PILLARS = subjectData.pillars as Record<string, Record<PillarCategory, string>>;

/**
 * A pillar with the names its subject uses: English calls Procedure "Evidence & Analysis".
 * Give every subject the numbers cover; when they span different names, the maths ones
 * are used, except that "Calculation" becomes "Accuracy" (it then also counts grammar and facts).
 */
export function pillarFor(pillar: PillarCategory, subjects?: string | string[] | null) {
  const base = PILLARS[pillar];
  const list = Array.isArray(subjects) ? subjects : subjects ? [subjects] : [];
  const writing = list.filter((s) => SUBJECT_PILLARS[s]);
  if (writing.length === 0) return base;
  if (list.length === 1) {
    const name = SUBJECT_PILLARS[list[0]][pillar];
    return { ...base, label: name, short: name };
  }
  return pillar === 'FAC' ? { ...base, label: 'Accuracy & Recall', short: 'Accuracy' } : base;
}

export const PILLAR_ORDER: PillarCategory[] = ['CON', 'STR', 'PRC', 'FAC', 'COM', 'TST'];

/** `level` 2+ shows the supportive friction callout. */
export const AFFECT_META: Record<
  AffectState,
  { label: string; tone: string; badge: string; level: number }
> = {
  CONFIDENT_MASTERY: {
    label: 'Confident Mastery',
    tone: 'Steady and assured',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    level: 0,
  },
  PRODUCTIVE_STRUGGLE: {
    label: 'Productive Struggle',
    tone: 'Working hard and getting there',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    level: 1,
  },
  RUSHED_CARELESSNESS: {
    label: 'Rushing',
    tone: 'Moving fast and skipping checks',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    level: 1,
  },
  COGNITIVE_OVERLOAD_AVOIDANCE: {
    label: 'Overloaded',
    tone: 'Stopping or avoiding when it gets heavy',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    level: 2,
  },
  HIGH_FRICTION_FRUSTRATION: {
    label: 'High Friction',
    tone: 'Frustration detected',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    level: 3,
  },
};

export const EQAO_LEVELS: EQAOLevel[] = ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'];

export function eqaoLabel(level: EQAOLevel) {
  return `Level ${level.split('_')[1]}`;
}
