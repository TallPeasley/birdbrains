import { Calculator, Compass, Lightbulb, ListOrdered, MessageSquareText, SearchCheck, type LucideIcon } from 'lucide-react';
import type { PillarCategory } from '@/types/birdBrains';

/** One standard icon per pillar, for places that show the pillars as cards or tiles. */
export const PILLAR_ICONS: Record<PillarCategory, LucideIcon> = {
  CON: Lightbulb,
  STR: Compass,
  PRC: ListOrdered,
  FAC: Calculator,
  COM: MessageSquareText,
  TST: SearchCheck,
};
