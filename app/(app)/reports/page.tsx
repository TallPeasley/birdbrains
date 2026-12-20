import { appPage } from '@/lib/seo';
import ReportsDashboard from '@/components/reports/ReportsDashboard';

export const metadata = appPage('Progress & Class Reports · Quark');

export default function ReportsPage() {
  return <ReportsDashboard />;
}
