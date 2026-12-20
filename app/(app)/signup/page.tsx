import { appPage } from '@/lib/seo';
import DashboardDoor from '@/components/DashboardDoor';

export const metadata = appPage('Sign up · Quark');

export default function SignUpPage() {
  return <DashboardDoor signUp />;
}
