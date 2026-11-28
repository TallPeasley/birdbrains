import PlansPage from '@/components/PlansPage';

const DESCRIPTION =
  'Quark is free for 10 uploads a month. Premium ($15/month) adds unlimited uploads and deeper diagnosis; Max ($29/month) adds textbook help, Google Classroom sync and class reports.';

export const metadata = {
  title: 'Plans & Pricing · Quark',
  description: DESCRIPTION,
  alternates: { canonical: '/plans' },
  openGraph: { type: 'website', siteName: 'Quark by Boson', title: 'Plans & Pricing · Quark', description: DESCRIPTION, url: '/plans' },
};

export default function PlansRoutePage() {
  return <PlansPage />;
}
