import type { Viewport } from 'next';
import SiteShell from '@/components/site/SiteShell';

/** Matches the paper colour, so a phone's browser bar blends into the page. */
export const viewport: Viewport = { themeColor: '#e2edfa' };

/** Public pages: Quark's own look (app/site.css). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
