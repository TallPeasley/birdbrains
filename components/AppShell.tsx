'use client';

import { usePathname } from 'next/navigation';
import AppBar from '@/components/AppBar';
import FreeMonthNote from '@/components/FreeMonthNote';
import TesterBar from '@/components/TesterBar';
import { SiteFooter, SiteHeader } from '@/components/site/SiteShell';

/** Parent and teacher pages sit on the same paper as the public page written for them. The rest are on blue. */
const PAPER: Record<string, string> = { '/parent': 'physics', '/teacher': 'biology' };

/** The site's header and footer around the signed-in pages, with the dashboard bar under the header. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="qs-app" data-paper={PAPER[usePathname()] ?? 'math'}>
      <SiteHeader />
      <TesterBar />
      <AppBar />
      <main id="main" className="qs-wrap pb-20 pt-8 sm:pt-10"><FreeMonthNote />{children}</main>
      <SiteFooter />
    </div>
  );
}
