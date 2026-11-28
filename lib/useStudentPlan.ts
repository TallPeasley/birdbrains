'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { normalizePlan } from '@/lib/plans';
import { useSession } from '@/lib/session';
import type { PlanTier } from '@/types/birdBrains';

/**
 * The plan the active student acts on: their own, or a linked parent's or teacher's if
 * higher (the API decides, through GET /students/{id}/usage). Demo mode shows every
 * feature, so it is Max. Until the usage loads it falls back to the account's own plan.
 */
export function useStudentPlan(): PlanTier {
  const { live, profile, activeStudentId, getToken, dataVersion } = useSession();
  const [plan, setPlan] = useState<PlanTier | null>(null);
  useEffect(() => {
    if (!live || !activeStudentId) {
      setPlan(null);
      return;
    }
    let cancelled = false;
    getToken()
      .then((t) => api.usage(t, activeStudentId))
      .then((u) => !cancelled && setPlan(normalizePlan(u.plan)))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [live, activeStudentId, getToken, dataVersion, profile?.plan]);
  if (!live) return 'max';
  return plan ?? normalizePlan(profile?.plan);
}
