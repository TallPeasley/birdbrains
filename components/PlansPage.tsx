'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Loader2, Minus } from 'lucide-react';
import { api } from '@/lib/api';
import { useRole } from '@/lib/roleContext';
import { useSession } from '@/lib/session';
import {
  DEMO_FREE_USAGE,
  DEMO_MAX_USAGE,
  DEMO_PRO_USAGE,
  PlanBadge,
  UploadsLeftMeter,
} from '@/components/PlanUsageBanner';
import type { ApiUsage, PlanTier } from '@/types/birdBrains';
import {
  FEATURES,
  PLANS,
  PLAN_NAMES,
  PLAN_TAGLINES,
  hasFeature,
  normalizePlan,
  planRank,
  type FeatureCategory,
} from '@/lib/plans';
import { formatPrice, ManageBillingButton, UpgradeButton, UpgradeReturnNotice, useBillingPrice } from '@/components/billing/Billing';

const CATEGORIES: FeatureCategory[] = [
  'Uploads & Ingestion',
  'AI Diagnostics',
  'Affect & Scaffolding',
  'Worksheets & Practice',
  'Parent & School',
];

const SUMMARY: Record<PlanTier, string> = {
  free: 'Step-by-step diagnosis, error codes and practice worksheets for every student and parent.',
  premium: 'Everything in Free with no upload cap, deeper diagnosis, mood-aware practice and mastery forecasts.',
  max: 'Everything in Premium, plus textbook help, Google Classroom sync and whole-class reports.',
};

const CARD_STYLE: Record<PlanTier, string> = {
  free: '',
  premium: 'border-indigo-300 bg-gradient-to-b from-indigo-50/50 via-white to-white ring-1 ring-indigo-200',
  max: 'border-violet-300 bg-gradient-to-b from-violet-50/50 via-white to-white ring-1 ring-violet-200',
};

const CHECK_COLOR: Record<PlanTier, string> = {
  free: 'text-emerald-600',
  premium: 'text-indigo-600',
  max: 'text-violet-600',
};

/** The few features each card calls out (the table below lists all of them). */
const HIGHLIGHTS: Record<PlanTier, string[]> = {
  free: [
    '10 uploads per student each month',
    'Handwriting read into clean math, with the exact line of each mistake',
    'Every mistake sorted into six pillars: Concepts, Strategy, Procedure, Calculation, Communication and Test habits',
    '3-stage practice worksheets online, nightly and as PDFs',
    'Parent dashboard with linked student accounts',
  ],
  premium: [
    'Unlimited uploads',
    'Deep diagnosis of why each mistake happened',
    'Mood signals from handwriting, with practice that adapts to them',
    'Mastery charts and EQAO level forecast',
    'Slides, bulk uploads (25 files) and Chrome extension',
    'Canvas and Brightspace (coming soon)',
  ],
  max: [
    'Everything in Premium',
    'Textbook pages and PDF booklets with hints, not answers',
    'Google Classroom sync and assignment import',
    'Teacher class overview and cohort reports',
  ],
};

export default function PlansPage() {
  const { role } = useRole();
  const { live, demo, ready, signedIn, profile, activeStudentId, getToken } = useSession();
  const [usage, setUsage] = useState<ApiUsage | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoTier, setDemoTier] = useState<PlanTier>('free');
  const billingPrice = useBillingPrice();
  const canBuy = live && !!profile && !!billingPrice?.configured && !profile.tester;

  useEffect(() => {
    if (!live || !activeStudentId) {
      setUsage(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getToken()
      .then((t) => api.usage(t, activeStudentId))
      .then((u) => {
        if (!cancelled) setUsage(u);
      })
      .catch(() => {
        if (!cancelled) setUsage(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [live, activeStudentId, getToken]);

  const effectiveUsage = live
    ? usage
    : demoTier === 'max'
      ? DEMO_MAX_USAGE
      : demoTier === 'premium'
        ? DEMO_PRO_USAGE
        : DEMO_FREE_USAGE;
  // What the student gets (their own or a parent's plan) vs. what this account pays for.
  const currentPlan = normalizePlan(effectiveUsage?.plan ?? profile?.plan ?? demoTier);
  const ownPlan = normalizePlan(live ? profile?.plan : demoTier);
  // Nobody has a plan (or a dashboard) until they have an account.
  const hasAccount = !live || !!profile;

  function action(plan: PlanTier) {
    if (!hasAccount && plan === 'free') {
      // While sign-in is still being checked, don't offer a sign-up to someone who has an account.
      return ready ? (
        <Link href="/#get-started" className="btn btn-primary w-full">
          {signedIn ? 'Finish setting up' : 'Start free'}
        </Link>
      ) : (
        <span className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700">
          Included on every account
        </span>
      );
    }
    if (plan === currentPlan) {
      return (
        <div className="space-y-3">
          <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <Check className="h-4 w-4" aria-hidden /> {ownPlan === plan ? 'Your plan' : 'Covered by a linked account'}
          </span>
          {plan !== 'free' && live && profile?.hasBilling && <ManageBillingButton />}
        </div>
      );
    }
    if (plan === 'free') {
      return (
        <span className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700">
          {planRank(currentPlan) > 0 ? 'Included in your plan' : 'Included on every account'}
        </span>
      );
    }
    if (planRank(plan) < planRank(currentPlan) && ownPlan !== currentPlan) {
      return (
        <span className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700">
          Included in your plan
        </span>
      );
    }
    if (canBuy) return <UpgradeButton plan={plan} />;
    if (live && profile?.tester) {
      return <p className="text-center text-xs text-slate-500">Testing account: switch plans from the tester bar.</p>;
    }
    if (!live || !profile) {
      return (
        <Link href="/account" className="btn btn-primary w-full">
          Sign up to get {PLAN_NAMES[plan]}
        </Link>
      );
    }
    return <p className="text-center text-xs text-slate-500">Online upgrades are opening soon.</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Plans &amp; monthly usage</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Free, Premium and Max</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Every account starts on Free. A parent&apos;s plan covers every linked child, and a teacher&apos;s covers the
            students they import.
          </p>
        </div>
        {hasAccount && (
          <Link href={`/${role}`} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to dashboard
          </Link>
        )}
      </header>

      {live && <UpgradeReturnNotice />}

      {demo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <span>
            <strong>Demo preview:</strong> switch between sample plans to see how the page responds.
          </span>
          <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-amber-200" role="radiogroup" aria-label="Preview plan">
            {PLANS.map((tier) => (
              <button
                key={tier}
                type="button"
                role="radio"
                aria-checked={demoTier === tier}
                onClick={() => setDemoTier(tier)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  demoTier === tier ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {PLAN_NAMES[tier]}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="card flex items-center gap-2 p-5 text-sm text-slate-500" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Loading your plan and monthly upload count…
        </div>
      ) : (
        effectiveUsage && <UploadsLeftMeter usage={effectiveUsage} />
      )}

      {/* Plan cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <section
            key={plan}
            className={`card flex flex-col justify-between p-5 sm:p-6 ${CARD_STYLE[plan]}`}
            aria-labelledby={`${plan}-plan-heading`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={`${plan}-plan-heading`} className="text-lg font-semibold text-slate-900">
                  {PLAN_NAMES[plan]}
                </h2>
                {plan === 'premium' ? (
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">Most popular</span>
                ) : (
                  <PlanBadge plan={plan} />
                )}
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {plan === 'free' ? (
                  <>
                    $0 <span className="text-sm font-normal text-slate-500">/ month</span>
                  </>
                ) : (
                  formatPrice(billingPrice, plan)
                )}
              </p>
              <p className="text-sm font-medium text-slate-700">{PLAN_TAGLINES[plan]}</p>
              <p className="mt-2 text-sm text-slate-600">{SUMMARY[plan]}</p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {HIGHLIGHTS[plan].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${CHECK_COLOR[plan]}`} aria-hidden />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 border-t border-slate-200 pt-4">{action(plan)}</div>
          </section>
        ))}
      </div>

      {/* Full comparison */}
      <section className="card overflow-hidden" aria-labelledby="compare-heading">
        <div className="border-b border-slate-200 p-4 sm:p-6">
          <h2 id="compare-heading" className="text-lg font-semibold text-slate-900">
            Compare every feature
          </h2>
          <p className="mt-1 text-sm text-slate-500">Older diagnostics keep the features of the plan they were graded under.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <caption className="sr-only">Features included in Free, Premium and Max</caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="px-4 py-3 font-semibold sm:px-6">
                  Feature
                </th>
                {PLANS.map((plan) => (
                  <th
                    key={plan}
                    scope="col"
                    className={`w-24 px-2 py-3 text-center font-semibold ${hasAccount && plan === currentPlan ? 'text-indigo-700' : ''}`}
                  >
                    {PLAN_NAMES[plan]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CATEGORIES.map((category) => (
                <Fragment key={category}>
                  <tr className="border-b border-slate-200 bg-slate-50/60">
                    <th colSpan={4} scope="colgroup" className="px-4 py-2 text-left text-xs font-semibold text-slate-700 sm:px-6">
                      {category}
                    </th>
                  </tr>
                  {/* 'unlimited_uploads' is shown by the allowance row */}
                  {FEATURES.filter((f) => f.category === category && f.id !== 'unlimited_uploads').map((f) => (
                    <tr key={f.id} className="border-b border-slate-100 last:border-0">
                      <th scope="row" className="px-4 py-3 text-left font-normal sm:px-6">
                        <span className="block font-semibold text-slate-900">{f.name}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">{f.description}</span>
                      </th>
                      {PLANS.map((plan) => (
                        <td key={plan} className="px-2 py-3 text-center">
                          {f.id === 'upload_cap' ? (
                            <span className="text-xs font-medium text-slate-600">{plan === 'free' ? '10 / month' : 'Unlimited'}</span>
                          ) : f.comingSoon && hasFeature(plan, f.id) ? (
                            <span className="text-xs font-medium text-slate-600">Coming soon</span>
                          ) : hasFeature(plan, f.id) ? (
                            <Check
                              className={`mx-auto h-4 w-4 ${CHECK_COLOR[plan]}`}
                              aria-label={`Included in ${PLAN_NAMES[plan]}`}
                            />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label={`Not in ${PLAN_NAMES[plan]}`} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
