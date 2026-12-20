'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AccountCard from '@/components/AccountCard';
import { useSession } from '@/lib/session';
import { useRole } from '@/lib/roleContext';

/**
 * Where the header's Dashboard button leads: straight to your own dashboard if this browser is still signed in, else
 * two buttons, Log in and Sign up. With `signUp` it is the sign-up page, which also sends a signed-in visitor on.
 */
export default function DashboardDoor({ signUp = false }: { signUp?: boolean }) {
  const { live, ready, signedIn, profile } = useSession();
  const { role } = useRole();
  const router = useRouter();
  const home = !live ? `/${role}` : profile ? `/${profile.role}` : null;

  useEffect(() => {
    if (home) router.replace(home);
  }, [home, router]);

  const waiting = home !== null || !ready;
  return (
    <div className="mx-auto max-w-xl">
      <h1>{signUp ? 'Sign up' : 'Your dashboard'}</h1>
      <p role="status" className="mb-6 mt-2">
        {waiting ? 'Opening your dashboard…' : signedIn ? 'One more step.' : signUp ? 'It’s free to start.' : 'Log in or sign up to open it.'}
      </p>
      {!waiting && (
        <>
          <AccountCard signUp={signUp} />
          <p className="mt-6">Just looking? <Link href="/demo" className="qs-link">Open the demo dashboard</Link></p>
        </>
      )}
    </div>
  );
}
