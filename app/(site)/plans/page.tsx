import PlansPage from '@/components/PlansPage';
import { pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/plans',
  'Plans & Pricing',
  'Binders with unlimited saving are free, with 10 AI homework checks a month. Premium ($15/month) adds unlimited checks and deeper diagnosis; Max ($29/month) adds textbook help, Google Classroom import (beta) and class reports.',
);

export default function PlansRoutePage() {
  return <PlansPage />;
}
