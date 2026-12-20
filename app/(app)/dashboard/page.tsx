import { appPage } from '@/lib/seo';
import DashboardDoor from '@/components/DashboardDoor';

export const metadata = appPage('Your dashboard · Quark');

export default function DashboardPage() {
  return <DashboardDoor />;
}
