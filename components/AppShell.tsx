'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/Navbar';
import TesterBar from '@/components/TesterBar';
import { SiteFooter } from '@/components/site/SiteShell';

/** Parent and teacher pages sit on the same paper as the public page written for them. The rest are on blue. */
const PAPER: Record<string, string> = { '/parent': 'physics', '/teacher': 'biology' };

/** Header, main and footer for the signed-in pages, in the same look as the public site. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="qs-app" data-paper={PAPER[usePathname()] ?? 'math'}>
      <Navbar />
      <TesterBar />
      <main id="main" className="qs-wrap pb-20 pt-8 sm:pt-10">{children}</main>
      <SiteFooter />
    </div>
  );
}
