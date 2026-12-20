'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { FEATURES, PLAN_NAMES, hasFeature, requiredPlan, type Feature } from '@/lib/plans';

/** A small "Premium" / "Max" pill for a locked control or heading. */
export function PlanBadge({ feature, className = '' }: { feature: Feature; className?: string }) {
  const plan = requiredPlan(feature);
  if (plan === 'free') return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
        plan === 'max' ? 'bg-violet-100 text-violet-800' : 'bg-indigo-100 text-indigo-800'
      } ${className}`}
    >
      <Lock className="h-3 w-3" aria-hidden />
      {PLAN_NAMES[plan]}
    </span>
  );
}

/** "Premium feature" / "Max feature", on an item that is open to see. Used on the sample screens. */
export function FeatureTag({ feature }: { feature: Feature }) {
  const plan = requiredPlan(feature);
  if (plan === 'free') return null;
  return (
    <span
      data-feature-tag
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-semibold text-white ${
        plan === 'max' ? 'bg-violet-700' : 'bg-indigo-700'
      }`}
    >
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      {PLAN_NAMES[plan]} feature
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
        <PlanBadge feature={feature} />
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
        <PlanBadge feature={feature} />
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
