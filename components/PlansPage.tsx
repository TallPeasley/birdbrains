'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Check, Loader2, Minus } from 'lucide-react';
import { api } from '@/lib/api';
import { useRole } from '@/lib/roleContext';
import { useSession } from '@/lib/session';
import { DEMO_FREE_USAGE, DEMO_MAX_USAGE, DEMO_PRO_USAGE, UploadsLeftMeter } from '@/components/PlanUsageBanner';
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
  type FeatureInfo,
} from '@/lib/plans';
import { formatPrice, ManageBillingButton, UpgradeButton, UpgradeReturnNotice, useBillingPrice } from '@/components/billing/Billing';
import { NextStep, PageHead } from '@/components/site/Page';
import { longDate } from '@/lib/freeMonth';
import PlanSwitch from '@/components/site/PlanSwitch';

/** Feature groups in table order, with the plain name shown for each. */
const CATEGORIES: [FeatureCategory, string][] = [
  ['Uploads & Ingestion', 'Uploads'],
  ['AI Diagnostics', 'Diagnosis'],
  ['Affect & Scaffolding', 'Mood and support'],
  ['Worksheets & Practice', 'Worksheets and practice'],
  ['Parent & School', 'Parents and schools'],
];

const SUMMARY: Record<PlanTier, string> = {
  free: 'A binder for every subject that keeps all your work, plus 10 AI homework checks a month.',
  premium: 'Everything in Free with unlimited AI checks, deeper diagnosis, mood-aware practice and level forecasts.',
  max: 'Everything in Premium, plus textbook help, Google Classroom import (beta) and whole-class reports.',
};

/** The few features each column calls out (the table below lists all of them). */
const HIGHLIGHTS: Record<PlanTier, string[]> = {
  free: [
    'A binder for every subject, with unlimited saving',
    '10 AI homework checks per student each month',
    'Handwriting read into clean math, with the exact line of each mistake',
    'Every mistake sorted into six pillars: Concepts, Strategy, Procedure, Calculation, Communication and Test habits',
    '3-stage math worksheets online, nightly and as PDFs',
    'Parent dashboard with linked student accounts',
    'Mastery charts for every strand',
  ],
  premium: [
    'Unlimited AI homework checks',
    'Deep diagnosis of why each mistake happened',
    'Mood signals from handwriting, with practice that adapts to them',
    'EQAO level forecast',
    'Slides and bulk uploads (25 files)',
    'Canvas and Brightspace (coming soon)',
  ],
  max: [
    'Everything in Premium',
    'Textbook pages and PDF booklets with hints, not answers',
    'Google Classroom import (beta, limited places)',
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
        <Link href="/signup" className="qs-btn w-full">
          {signedIn ? 'Finish setting up' : 'Start free'}
        </Link>
      ) : (
        <PlanNote>Included on every account</PlanNote>
      );
    }
    if (plan === currentPlan && live && profile?.freeMonth?.active && ownPlan === plan) {
      return (
        <div className="space-y-3">
          <PlanNote>Free until {longDate(profile.freeMonth.endsAt)}</PlanNote>
          {canBuy && <UpgradeButton plan="premium" label="Keep Premium" />}
        </div>
      );
    }
    if (plan === currentPlan) {
      return (
        <div className="space-y-3">
          <PlanNote>
            <Check className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden /> {ownPlan === plan ? 'Your plan' : 'Covered by a linked account'}
          </PlanNote>
          {plan !== 'free' && live && profile?.hasBilling && <ManageBillingButton />}
        </div>
      );
    }
    if (plan === 'free') {
      return <PlanNote>{planRank(currentPlan) > 0 ? 'Included in your plan' : 'Included on every account'}</PlanNote>;
    }
    if (planRank(plan) < planRank(currentPlan) && ownPlan !== currentPlan) {
      return <PlanNote>Included in your plan</PlanNote>;
    }
    if (canBuy) return <UpgradeButton plan={plan} />;
    if (live && profile?.tester) {
      return <p>Testing account: switch plans from the tester bar.</p>;
    }
    if (!live || !profile) {
      return (
        <Link href="/signup" className="qs-btn w-full">
          Sign up to get {PLAN_NAMES[plan]}
        </Link>
      );
    }
    return <p>Online upgrades are opening soon.</p>;
  }

  return (
    <>
      <PageHead
        title="Free, Premium and Max"
        lede="Every account starts on Free. A parent’s plan covers every linked child, and a teacher’s covers the students they import."
      >
        {hasAccount && <Link href={`/${role}`} className="qs-link py-2">Back to dashboard</Link>}
      </PageHead>

      <section className="pb-16 pt-10 sm:pb-24 sm:pt-14" aria-label="Plans and prices">
        <div className="qs-wrap">
          {live && <div className="qs-forms mb-8 empty:hidden"><UpgradeReturnNotice /></div>}

          {demo && (
            <div className="mb-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
              <p><strong>Demo preview:</strong> switch between sample plans to see how the page responds.</p>
              <PlanSwitch name="preview-plan" label="Preview plan" value={demoTier} onChange={setDemoTier} />
            </div>
          )}

          {/* One ruled sheet, a column per plan. The rows line up across columns on wide screens. */}
          <div className="border-y-2 border-[color:var(--ink)] lg:grid lg:grid-cols-3 lg:grid-rows-[repeat(4,auto)]">
            {PLANS.map((plan) => {
              const [amount, ...per] = (plan === 'free' ? '$0 / month' : formatPrice(billingPrice, plan)).split(' ');
              return (
                <section
                  key={plan}
                  aria-labelledby={`${plan}-plan-heading`}
                  className="border-t-2 border-[color:var(--ink)] py-8 first:border-t-0 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-6 lg:border-l lg:border-t-0 lg:border-[color:var(--edge)] lg:px-8 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h2 id={`${plan}-plan-heading`} className="qs-h3">{PLAN_NAMES[plan]}</h2>
                    </div>
                    <p className="mt-3 flex flex-wrap items-baseline gap-x-3">
                      <span className="qs-h1 font-extrabold tabular-nums">{amount}</span> <span className="font-semibold">{per.join(' ')}</span>
                    </p>
                  </div>
                  <div className="mt-5 lg:mt-0">
                    <p className="font-bold">{PLAN_TAGLINES[plan]}</p>
                    <p className="mt-1 max-w-[34rem]">{SUMMARY[plan]}</p>
                  </div>
                  <div className="qs-forms mt-6 max-w-[26rem] lg:mt-0 [&_.text-xs]:!leading-normal">{action(plan)}</div>
                  <ul className="mt-6 border-t border-[color:var(--edge)] lg:mt-0">
                    {HIGHLIGHTS[plan].map((line) => (
                      <li key={line} className="border-b border-[color:var(--edge)] py-3 last:border-b-0 last:pb-0">{line}</li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      {(loading || effectiveUsage) && (
        <section className="qs-tint py-12 sm:py-16" aria-labelledby="usage-heading">
          <div className="qs-wrap">
            <h2 id="usage-heading" className="qs-h3 mb-5">This month’s AI checks{demo ? ' (sample)' : ''}</h2>
            {loading ? (
              <p className="flex items-center gap-3" role="status">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                Loading your plan and monthly upload count…
              </p>
            ) : (
              effectiveUsage && (
                /* The shared meter with its badge as plain words and its bar in ink. */
                <div className="qs-forms [&_.bg-indigo-600]:bg-[color:var(--ink)] [&_.card]:p-5 [&_.text-xs]:!leading-normal [&_span.rounded-full]:!bg-transparent [&_span.rounded-full]:!px-0 [&_span.rounded-full]:!font-bold [&_span.rounded-full]:!text-[color:var(--ink)] [&_span.rounded-full]:!ring-0">
                  <UploadsLeftMeter usage={effectiveUsage} />
                </div>
              )
            )}
          </div>
        </section>
      )}

      <section className="qs-section" aria-labelledby="compare-heading">
        <div className="qs-wrap">
          <h2 id="compare-heading" className="qs-h2">Compare every feature</h2>
          <p className="qs-lede mt-5">Older results keep the features of the plan they were checked under.</p>

          {/* On phones each feature's name takes the full width with its three answers below, under a header that stays
              in view. Changing a table's display drops its meaning for screen readers, so the roles are written out. */}
          <table role="table" className="mt-10 block w-full sm:table sm:table-fixed">
            <caption className="sr-only">Features included in Free, Premium and Max</caption>
            <thead role="rowgroup" className="sticky top-0 z-10 block bg-white sm:table-header-group">
              <tr role="row" className="grid grid-cols-3 border-b-2 border-[color:var(--ink)] sm:table-row sm:border-0">
                <th role="columnheader" scope="col" className="sr-only text-left align-bottom sm:not-sr-only sm:!py-3 sm:shadow-[inset_0_-2px_0_var(--ink)] sm:font-bold">Feature</th>
                {PLANS.map((plan) => (
                  <th key={plan} role="columnheader" scope="col" className="py-3 text-left align-bottom font-bold leading-tight sm:w-[7.5rem] sm:text-center sm:shadow-[inset_0_-2px_0_var(--ink)] lg:w-[10rem]">
                    {PLAN_NAMES[plan]}
                    {hasAccount && plan === currentPlan && <span className="block text-base font-medium">Your plan</span>}
                  </th>
                ))}
              </tr>
            </thead>
            {CATEGORIES.map(([category, label]) => (
              <tbody key={category} role="rowgroup" className="block sm:table-row-group">
                <tr role="row" className="block sm:table-row">
                  <th role="rowheader" colSpan={4} scope="rowgroup" className="qs-h3 block border-b border-[color:var(--edge)] pb-3 pt-10 text-left font-extrabold sm:table-cell">{label}</th>
                </tr>
                {/* 'unlimited_uploads' is shown by the allowance row */}
                {FEATURES.filter((f) => f.category === category && f.id !== 'unlimited_uploads').map((f) => (
                  <tr key={f.id} role="row" className="grid grid-cols-3 border-b border-[color:var(--edge)] py-4 sm:table-row sm:py-0">
                    <th role="rowheader" scope="row" className="col-span-3 text-left font-normal sm:border-b sm:border-[color:var(--edge)] sm:py-4 sm:pr-8">
                      <span className="block font-bold leading-snug">{f.name}</span>
                      <span className="qs-soft mt-1 block max-w-[42rem] text-[1.0625rem] leading-normal">{f.description}</span>
                    </th>
                    {PLANS.map((plan) => (
                      <td key={plan} role="cell" className="pt-3 text-left text-base font-semibold sm:border-b sm:border-[color:var(--edge)] sm:py-4 sm:text-center">
                        <Answer feature={f} plan={plan} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <NextStep title="See it before you pick a plan." links={[['/families', 'For families'], ['/schools', 'For schools']]} />
    </>
  );
}

/** Where a button would go, when there is nothing to press. */
function PlanNote({ children }: { children: ReactNode }) {
  return <p className="flex min-h-[3.25rem] items-center gap-2 font-bold">{children}</p>;
}

function Answer({ feature, plan }: { feature: FeatureInfo; plan: PlanTier }) {
  if (feature.id === 'upload_cap') return <>{plan === 'free' ? '10 / month' : 'Unlimited'}</>;
  const included = hasFeature(plan, feature.id);
  if (included && feature.comingSoon) return <>Coming soon</>;
  const Icon = included ? Check : Minus;
  return (
    <>
      <Icon className={`inline h-6 w-6 ${included ? '' : 'qs-soft'}`} strokeWidth={included ? 3 : 2} aria-hidden />
      <span className="sr-only">{included ? 'Included' : 'Not included'}</span>
    </>
  );
}
