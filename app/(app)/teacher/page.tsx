import TeacherDashboard from '@/components/TeacherDashboard';
import { appPage } from '@/lib/seo';

export const metadata = appPage('Teacher Dashboard · Quark');

export default function TeacherPage() {
  return <TeacherDashboard />;
}
