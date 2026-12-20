import type { Viewport } from 'next';
import AppShell from '@/components/AppShell';

/** Matches the paper colour, so a phone's browser bar blends into the page. */
export const viewport: Viewport = { themeColor: '#e2edfa' };

/** Signed-in screens. Same look as the public pages. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
