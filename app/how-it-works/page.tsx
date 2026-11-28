import HowItWorks from '@/components/HowItWorks';

export const metadata = {
  title: 'How it works · Quark',
  description: 'Try Quark with sample work: the student view, then the parent view, on the Free, Premium or Max plan.',
  alternates: { canonical: '/how-it-works' },
  openGraph: { type: 'website', siteName: 'Quark by Boson', title: 'How it works · Quark', description: 'Try Quark with sample work: the student view, then the parent view, on the Free, Premium or Max plan.', url: '/how-it-works' },
};

export default function HowItWorksPage() {
  return <HowItWorks />;
}
