'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import { FEATURES, PLAN_NAMES, hasFeature, requiredPlan, type Feature } from '@/lib/plans';
import type { PlanTier } from '@/types/birdBrains';

/**
 * The padlock and plan name every panel carries: an open padlock when the panel is open to you,
 * a closed one on a dashed tag when it needs that plan.
 */
export function TierTag({
  feature,
  tier,
  locked = false,
  className = '',
}: {
  /** Names the plan through lib/plans.ts. Pass `tier` instead when no single feature fits. */
  feature?: Feature;
  tier?: PlanTier;
  locked?: boolean;
  className?: string;
}) {
  const plan = tier ?? (feature ? requiredPlan(feature) : 'free');
  const Icon = locked ? Lock : LockOpen;
  return (
    <span data-feature-tag data-tier={plan} data-locked={locked} className={`qs-tier ${className}`}>
      <Icon className="h-4 w-4" strokeWidth={2.5} aria-hidden />
      <span className="sr-only">{locked ? 'Locked, ' : 'Unlocked, '}</span>
      {PLAN_NAMES[plan]}
    </span>
  );
}

/** The card shown in place of a feature the current plan doesn't include. */
export function UpgradePrompt({ feature, compact = false }: { feature: Feature; compact?: boolean }) {
  const plan = requiredPlan(feature);
  const info = FEATURES.find((f) => f.id === feature);
  if (compact) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <TierTag feature={feature} locked />
        <span>{info?.name ?? 'This feature'} is on {PLAN_NAMES[plan]}.</span>
        <Link href="/plans" className="font-semibold text-indigo-700 hover:underline">
          See plans
        </Link>
      </p>
    );
  }
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
      <div className="flex items-center gap-2">
        <TierTag feature={feature} locked />
        <p className="font-semibold text-slate-900">{info?.name ?? 'This feature'}</p>
      </div>
      {info && <p className="mt-1 text-slate-600">{info.description}</p>}
      <Link href="/plans" className="btn btn-primary mt-3 inline-flex">
        Get {PLAN_NAMES[plan]}
      </Link>
    </div>
  );
}

/** Renders children when the plan has the feature, otherwise the upgrade prompt (or `fallback`). */
export function PlanGate({
  plan,
  feature,
  children,
  fallback,
}: {
  plan: string | null | undefined;
  feature: Feature;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  if (hasFeature(plan, feature)) return <>{children}</>;
  return <>{fallback === undefined ? <UpgradePrompt feature={feature} /> : fallback}</>;
}
