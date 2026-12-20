import PlansPage from '@/components/PlansPage';
import { pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/plans',
  'Plans & Pricing',
  'Quark is free for 10 uploads a month. Premium ($15/month) adds unlimited uploads and deeper diagnosis; Max ($29/month) adds textbook help, Google Classroom sync and class reports.',
);

export default function PlansRoutePage() {
  return <PlansPage />;
}
