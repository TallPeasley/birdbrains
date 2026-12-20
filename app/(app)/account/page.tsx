import { appPage } from '@/lib/seo';
import AccountSettings from '@/components/AccountSettings';

export const metadata = appPage('Account & Settings · Quark');

export default function AccountPage() {
  return <AccountSettings />;
}
