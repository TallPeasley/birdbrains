'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Lock, Sparkles } from 'lucide-react';
import type { ApiUsage, PlanTier } from '@/types/birdBrains';
import { PLAN_NAMES, normalizePlan } from '@/lib/plans';
import { MathNumber, MathText } from '@/components/MathText';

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

export function PlanBadge({ plan: raw }: { plan: PlanTier }) {
  const plan = normalizePlan(raw);
  const tone = {
    free: 'bg-slate-100 text-slate-700 ring-slate-200',
    premium: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    max: 'bg-violet-50 text-violet-700 ring-violet-200',
  }[plan];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tone}`}>
      {plan !== 'free' && <Sparkles className="h-3 w-3" aria-hidden />}
      {PLAN_NAMES[plan]}
    </span>
  );
}

export function UploadsLeftMeter({
  usage,
  compact = false,
  tag,
}: {
  usage: ApiUsage;
  compact?: boolean;
  /** Shown instead of the plan name on the sample screens. */
  tag?: ReactNode;
}) {
  const plan = normalizePlan(usage.plan);
  if (plan !== 'free' || usage.monthlyLimit === null || usage.remaining === null) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {tag ?? <PlanBadge plan={plan} />}
          <p className="text-sm font-medium text-slate-800">
            Unlimited uploads this month ·{' '}
            <span className="text-slate-500">
              <MathNumber value={usage.usedThisMonth} /> uploaded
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
          <PlanBadge plan="free" />
          <p className="text-sm font-semibold text-slate-900">
            <MathNumber value={exhausted ? 0 : remaining} /> of <MathNumber value={limit} /> uploads left this month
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
        aria-label="Uploads used this month"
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
                ? 'You have reached the Free monthly upload limit. Premium gives unlimited uploads, deep diagnosis, mood insights and mastery charts.'
                : 'Free includes 10 uploads per calendar month. Premium adds unlimited uploads, deep diagnosis, mood & friction insights and mastery charts.'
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
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
              <Lock className="h-3 w-3" aria-hidden /> {PLAN_NAMES[plan]} feature
            </span>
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
