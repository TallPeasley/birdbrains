import { appPage } from '@/lib/seo';
import PhoneUpload from '@/components/PhoneUpload';

export const metadata = appPage('Send photos · Quark');

export default function PhonePage() {
  return <PhoneUpload />;
}
