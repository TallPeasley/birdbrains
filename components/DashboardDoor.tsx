'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AccountCard from '@/components/AccountCard';
import { useSession } from '@/lib/session';
import { useRole } from '@/lib/roleContext';

/** Where the header's Dashboard button leads: straight to your own dashboard if this browser is still signed in, else the sign-in card. */
export default function DashboardDoor() {
  const { live, ready, profile } = useSession();
  const { role } = useRole();
  const router = useRouter();
  const home = !live ? `/${role}` : profile ? `/${profile.role}` : null;

  useEffect(() => {
    if (home) router.replace(home);
  }, [home, router]);

  const waiting = home !== null || !ready;
  return (
    <div className="mx-auto max-w-xl">
      <h1>Your dashboard</h1>
      <p role="status" className="mb-6 mt-2">{waiting ? 'Opening your dashboard…' : 'Sign in or create an account to open it.'}</p>
      {!waiting && (
        <>
          <AccountCard />
          <p className="mt-6">Just looking? <Link href="/demo" className="qs-link">Open the demo dashboard</Link></p>
        </>
      )}
    </div>
  );
}
