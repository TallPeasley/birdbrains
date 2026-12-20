import type { Viewport } from 'next';
import DemoDashboard from '@/components/DemoDashboard';
import { pageMeta } from '@/components/site/Page';

export const viewport: Viewport = { themeColor: '#e2edfa' };

export const metadata = pageMeta(
  '/demo',
  'Demo dashboard',
  'Click through the Quark student, parent and teacher dashboards with sample data. No account needed.',
);

export default function DemoPage() {
  return <DemoDashboard />;
}
