import { appPage } from '@/lib/seo';
import ParentDashboard from '@/components/parent/ParentDashboard';

export const metadata = appPage('Parent Dashboard · Quark');

export default function ParentPage() {
  return <ParentDashboard />;
}
