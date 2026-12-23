import { Suspense } from 'react';
import { appPage } from '@/lib/seo';
import { Loading } from '@/components/DashboardStates';
import StudentDashboard from '@/components/student/StudentDashboard';

export const metadata = appPage('Student Dashboard · Quark');

export default function StudentPage() {
  // The open tab comes from the address, which is only known in the browser.
  return (
    <Suspense fallback={<Loading variant="student" />}>
      <StudentDashboard />
    </Suspense>
  );
}
