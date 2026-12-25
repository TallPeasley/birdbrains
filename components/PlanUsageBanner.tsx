'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import type { ApiUsage, PlanTier } from '@/types/birdBrains';
import { PLAN_NAMES, normalizePlan } from '@/lib/plans';
import { MathNumber, MathText } from '@/components/MathText';
import { TierTag } from '@/components/billing/PlanGate';

export const DEMO_FREE_USAGE: ApiUsage = {
  studentId: 'stu_alexmercer99',
  plan: 'free',
  monthlyLimit: 10,
  usedThisMonth: 7,
  remaining: 3,
  resetsAt: '2026-12-01T00:00:00Z',
};

export const DEMO_PRO_USAGE: ApiUsage = {
  studentId: 'stu_alexmercer99',
  plan: 'premium',
  monthlyLimit: null,
  usedThisMonth: 7,
  remaining: null,
  resetsAt: '2026-12-01T00:00:00Z',
};

export const DEMO_MAX_USAGE: ApiUsage = { ...DEMO_PRO_USAGE, plan: 'max' };

export function UploadsLeftMeter({
  usage,
  compact = false,
}: {
  usage: ApiUsage;
  compact?: boolean;
}) {
  const plan = normalizePlan(usage.plan);
  if (plan !== 'free' || usage.monthlyLimit === null || usage.remaining === null) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <TierTag tier={plan} />
          <p className="text-sm font-medium text-slate-800">
            Unlimited AI checks ·{' '}
            <span className="text-slate-500">
              <MathNumber value={usage.usedThisMonth} /> this month
            </span>
          </p>
        </div>
        <Link
          href="/plans"
          className="btn-link text-xs"
        >
          Plan details
        </Link>
      </div>
    );
  }

  const limit = usage.monthlyLimit ?? 10;
  const remaining = usage.remaining ?? 0;
  const pct = Math.min(100, Math.round((usage.usedThisMonth / limit) * 100));
  const exhausted = remaining === 0;

  return (
    <div
      className={`card p-4 ${
        exhausted ? 'border-amber-300 bg-amber-50/60' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <TierTag tier="free" />
          <p className="text-sm font-semibold text-slate-900">
            <MathNumber value={exhausted ? 0 : remaining} /> of <MathNumber value={limit} /> AI checks left this month
          </p>
        </div>
        <Link
          href="/plans"
          className="btn btn-sm btn-primary"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          Upgrade to Premium
        </Link>
      </div>

      <div
        className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={usage.usedThisMonth}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-label="AI checks used this month"
      >
        <div
          className={`h-full rounded-full ${exhausted ? 'bg-rose-500' : 'bg-indigo-600'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {!compact && (
        <p className="mt-2 text-xs text-slate-600">
          <MathText
            text={
              exhausted
                ? 'You have used your Free AI checks for this month. You can still save work to your binders. Premium gives unlimited checks, deep diagnosis, mood insights and level forecasts.'
                : 'Free includes 10 AI homework checks per calendar month. Saving work is always unlimited. Premium adds unlimited checks, deep diagnosis, mood & friction insights and level forecasts.'
            }
          />
        </p>
      )}
    </div>
  );
}

/** A locked feature card. `plan` is the plan that unlocks it (Premium by default). */
export function LockedProCard({
  title,
  description,
  features,
  plan = 'premium',
}: {
  title: string;
  description: string;
  features?: string[];
  plan?: Exclude<PlanTier, 'free'>;
}) {
  return (
    <section className="card border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/50 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <TierTag tier={plan} locked />
          </div>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">
            <MathText text={title} />
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <MathText text={description} />
          </p>
          {features && features.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">
              {features.map((f) => (
                <li key={f}>
                  <MathText text={f} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <Link
          href="/plans"
          className="shrink-0 btn btn-primary"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          Get {PLAN_NAMES[plan]}
        </Link>
      </div>
    </section>
  );
}
