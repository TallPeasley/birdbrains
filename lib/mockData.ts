import raw from '@/mocks/birdBrainsMockData.json';
import type {
  ParentProjectionSummary,
  PillarQuirk,
  Stage2GradingAndAffectOutput,
  WS_3STAGE_V1,
} from '@/types/birdBrains';

// Typed views over the mock payload pack. Swap these for API calls later.
export const gradingOutput = withFlags(raw.stage2GradingAndAffectOutput as Stage2GradingAndAffectOutput);
export const worksheet = raw.ws3StageV1 as WS_3STAGE_V1;
export const parentSummary = raw.parentProjectionSummary as ParentProjectionSummary;

export const demoPersonas = {
  student: {
    id: 'stu_alexmercer99',
    name: 'Alex Mercer',
    detail: 'Grade 10 · MPM2D',
    initials: 'AM',
  },
  parent: {
    id: 'par_mercer_01',
    name: 'Jordan Mercer',
    detail: 'Parent of Alex',
    initials: 'JM',
  },
} as const;

/** The API marks pillars where a mistake started (`flagged`, never a strength); the
 *  hand-written sample data does it here from its mistakes. */
type Flaggable = { pillarQuirks?: PillarQuirk[]; entityExtractions: { misconceptionId: string }[] };

function flag<U extends Flaggable>(x: U): U {
  const pillars = new Set(x.entityExtractions.map((e) => e.misconceptionId.slice(0, 3)));
  return {
    ...x,
    pillarQuirks: x.pillarQuirks?.map((p): PillarQuirk =>
      pillars.has(p.pillar)
        ? { ...p, flagged: true, status: p.status === 'QUIRK' ? 'NEUTRAL' : p.status === 'NOT_SHOWN' ? 'ANTIQUIRK' : p.status }
        : p,
    ),
  };
}

function withFlags(g: Stage2GradingAndAffectOutput): Stage2GradingAndAffectOutput {
  return { ...flag(g), questionAnalyses: g.questionAnalyses?.map((q) => flag(q)) };
}
