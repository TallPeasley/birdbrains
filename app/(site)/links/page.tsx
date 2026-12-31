import type { Metadata } from 'next';
import BioLinks from '@/components/site/BioLinks';
import { pageMeta } from '@/components/site/Page';

export const metadata: Metadata = {
  ...pageMeta('/links', 'Quark links', 'Make a free Quark account, see the sample binders, or find out how it works.'),
  // The page our social profiles point to. Search results should lead to the pages it links to.
  robots: { index: false, follow: true },
};

export default function LinksPage() {
  return <BioLinks />;
}
