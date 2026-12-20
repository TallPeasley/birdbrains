import HowItWorks from '@/components/HowItWorks';
import { pageMeta } from '@/components/site/Page';

export const metadata = pageMeta(
  '/how-it-works',
  'How it works',
  'Try Quark with sample work: the student view, then the parent view, on the Free, Premium or Max plan.',
);

export default function HowItWorksPage() {
  return <HowItWorks />;
}
