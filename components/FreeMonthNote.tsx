'use client';

import Link from 'next/link';
import { useSession } from '@/lib/session';
import { longDate } from '@/lib/freeMonth';

const DAY = 24 * 60 * 60 * 1000;

/** One line above the signed-in pages, for the last 5 days of a free month and the 7 days after it. */
export default function FreeMonthNote() {
  const { live, profile } = useSession();
  const month = live ? profile?.freeMonth : null;
  if (!month || month.paid) return null;
  const left = new Date(month.endsAt).getTime() - Date.now();
  if (left > 5 * DAY || left < -7 * DAY) return null;
  return (
    <p role="status" className="mb-6 border-b-2 border-[color:var(--ink)] pb-4">
      {month.active
        ? `Your free month of Premium ends on ${longDate(month.endsAt)}. Then you go back to Free, and nothing is charged.`
        : `Your free month of Premium ended on ${longDate(month.endsAt)}. You are on Free, and nothing was charged.`}{' '}
      <Link href="/plans" className="qs-link">{month.active ? 'Keep Premium' : 'See plans'}</Link>
    </p>
  );
}
