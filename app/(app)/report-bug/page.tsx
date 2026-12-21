import { appPage } from '@/lib/seo';
import BugReport from '@/components/BugReport';

export const metadata = appPage('Report a bug · Quark');

export default function ReportBugPage() {
  return <BugReport />;
}
