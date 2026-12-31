'use client';

import { useEffect, useRef, useState } from 'react';
import { CreditCard, Loader2, Sparkles } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { LIST_PRICES, PLAN_NAMES, normalizePlan, planRank } from '@/lib/plans';
import type { BillingPrice, PlanTier } from '@/types/birdBrains';

type PaidPlan = Exclude<PlanTier, 'free'>;

/** "$15 CAD / month" from Stripe, or the list price while Stripe is unknown. */
export function formatPrice(p: BillingPrice | null, plan: PaidPlan): string {
  const live = p?.configured ? p[plan] : undefined;
  if (!live || live.amount == null || !live.currency) return `$${LIST_PRICES[plan]} CAD / month`;
  const money = new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: live.currency.toUpperCase(),
    currencyDisplay: 'narrowSymbol',
  }).format(live.amount / 100);
  return `${money} ${live.currency.toUpperCase()}${live.interval ? ` / ${live.interval}` : ''}`;
}

/** Premium and Max prices from Stripe. null while loading or when the API can't be reached. */
export function useBillingPrice(): BillingPrice | null {
  const { live } = useSession();
  const [price, setPrice] = useState<BillingPrice | null>(null);
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    api
      .billingPrice()
      .then((p) => !cancelled && setPrice(p))
      .catch(() => !cancelled && setPrice(null));
    return () => {
      cancelled = true;
    };
  }, [live]);
  return price;
}

const CHECKOUT_ERRORS: Record<string, string> = {
  ALREADY_ON_PLAN: 'This account is already on that plan.',
  ALREADY_PRO: 'This account is already on that plan.',
  COVERED_BY_PARENT: 'A parent account linked to you already covers this plan.',
  BILLING_NOT_CONFIGURED: 'Online upgrades are not open yet.',
};

/** Subscribes to Premium or Max (Stripe Checkout), or switches a paying account in place. */
export function UpgradeButton({ plan = 'premium', label }: { plan?: PaidPlan; label?: string }) {
  const { getToken, profile } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // On a free month nothing is being paid yet, so this is a first subscription.
  const freeMonth = Boolean(profile?.freeMonth?.active);
  const current = freeMonth ? 'free' : normalizePlan(profile?.plan);
  const downgrade = planRank(plan) < planRank(current);
  const text = label ?? `${downgrade ? 'Switch' : 'Upgrade'} to ${PLAN_NAMES[plan]}`;
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn btn-primary w-full"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            const res = await api.startCheckout(await getToken(), plan);
            if (res.url) window.location.assign(res.url);
            else window.location.assign(`/account?upgrade=success&plan=${plan}`);
          } catch (e) {
            const detail = e instanceof ApiError ? e.message : '';
            setError(CHECKOUT_ERRORS[detail] ?? (detail || 'Checkout could not be started. Please try again.'));
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
        {busy ? (current === 'free' ? 'Opening secure checkout…' : 'Switching plan…') : text}
      </button>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
      <p className="text-xs text-slate-500">
        {current === 'free'
          ? `${freeMonth ? 'Paying starts today; free days you have left are not added on. ' : ''}Payment is handled by Stripe. Cancel any time from your account page.`
          : 'Your subscription changes now; Stripe adjusts the charge for the rest of the month.'}
      </p>
    </div>
  );
}

/** Opens Stripe's customer portal: change card, see invoices, switch plan, cancel. */
export function ManageBillingButton() {
  const { getToken } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="space-y-1">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            const { url } = await api.billingPortal(await getToken());
            window.location.assign(url);
          } catch {
            setError('The billing page could not be opened. Please try again.');
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
        Manage billing
      </button>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Back from Stripe Checkout (?upgrade=success&plan=premium|max, or ?upgrade=cancelled). The
 * webhook sets the plan a few seconds after payment, so on success the profile is re-read
 * until it shows the plan that was bought.
 */
export function UpgradeReturnNotice() {
  const { live, profile, refreshProfile } = useSession();
  const [status, setStatus] = useState<'success' | 'cancelled' | null>(null);
  const [bought, setBought] = useState<PaidPlan>('premium');
  const [waiting, setWaiting] = useState(false);
  const refresh = useRef(refreshProfile);
  refresh.current = refreshProfile;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get('upgrade');
    if (value === 'success' || value === 'cancelled') setStatus(value);
    if (params.get('plan') === 'max') setBought('max');
  }, []);

  const active = normalizePlan(profile?.plan) === bought;
  useEffect(() => {
    if (!live || status !== 'success' || active) {
      setWaiting(false);
      return;
    }
    setWaiting(true);
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      refresh.current().catch(() => undefined);
      if (tries >= 10) {
        window.clearInterval(timer);
        setWaiting(false);
      }
    }, 2000);
    return () => window.clearInterval(timer);
  }, [live, status, active]);

  if (!status) return null;
  if (status === 'cancelled') {
    return (
      <p role="status" className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        Checkout was cancelled. You were not charged.
      </p>
    );
  }
  const name = PLAN_NAMES[bought];
  return (
    <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
      {active
        ? `Thanks! ${name} is now active on your account.`
        : waiting
          ? `Done. Turning on ${name}…`
          : `${name} can take a minute to appear; refresh this page if it still shows your old plan.`}
    </p>
  );
}
