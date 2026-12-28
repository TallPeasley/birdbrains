'use client';

import { usePathname } from 'next/navigation';
import AppBar from '@/components/AppBar';
import GuardianWait from '@/components/account/GuardianWait';
import TesterBar from '@/components/TesterBar';
import { SiteFooter, SiteHeader } from '@/components/site/SiteShell';
import { useSession } from '@/lib/session';

/** Parent and teacher pages sit on the same paper as the public page written for them. The rest are on blue. */
const PAPER: Record<string, string> = { '/parent': 'physics', '/teacher': 'biology' };

/** The site's header and footer around the signed-in pages, with the dashboard bar under the header. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const paper = PAPER[usePathname()] ?? 'math';
  const { live, profile } = useSession();
  const waiting = live && profile?.needsGuardian === true;
  return (
    <div className="qs-app" data-paper={paper}>
      <SiteHeader />
      <TesterBar />
      {!waiting && <AppBar />}
      <main id="main" className="qs-wrap pb-20 pt-8 sm:pt-10">{waiting ? <GuardianWait /> : children}</main>
      <SiteFooter />
    </div>
  );
}
