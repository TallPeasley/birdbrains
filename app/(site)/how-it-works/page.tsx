import HowItWorks from '@/components/HowItWorks';
import { pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/how-it-works',
  'How it works',
  'Send a photo of homework: Quark solves it, finds the mistake and files the page. See the three steps, then click through the real dashboard with sample work.',
);

export default function HowItWorksPage() {
  return <HowItWorks />;
}
