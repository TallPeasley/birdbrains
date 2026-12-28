'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Notice } from '@/components/DashboardStates';
import { API_URL } from '@/lib/api';

/** Hands Google's one-time answer to the API, which finishes connecting and opens the dashboard. */
export default function ClassroomReturn() {
  useEffect(() => {
    // replace: the Back button must not return to a used code.
    window.location.replace(API_URL ? `${API_URL}/classroom/callback${window.location.search}` : '/dashboard');
  }, []);
  return (
    <Notice title="Connecting Google Classroom…">
      <p>This takes a moment. If nothing happens, <Link href="/dashboard" className="qs-link">go back to your dashboard</Link> and try again.</p>
    </Notice>
  );
}
