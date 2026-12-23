'use client';

import { Suspense, useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { AppBarView } from '@/components/AppBar';
import CaptureModal from '@/components/CaptureModal';
import TeacherDashboard from '@/components/TeacherDashboard';
import ParentDashboard from '@/components/parent/ParentDashboard';
import ReportsDashboard from '@/components/reports/ReportsDashboard';
import { SiteFooter, SiteHeader } from '@/components/site/SiteShell';
import StudentDashboard from '@/components/student/StudentDashboard';
import { IS_LIVE } from '@/lib/api';
import { DemoRoleProvider, showStudentTab, type Role } from '@/lib/roleContext';
import { DemoSessionProvider } from '@/lib/session';

const VIEWS = ['student', 'parent', 'teacher', 'reports', 'upload'] as const;
type DemoView = (typeof VIEWS)[number];
const PAPER: Partial<Record<DemoView, string>> = { parent: 'physics', teacher: 'biology' };
const isView = (x: string): x is DemoView => (VIEWS as readonly string[]).includes(x);

/**
 * The real dashboards with sample data, open to anyone on every build. Nothing here signs in, calls the API or
 * saves. Links between dashboards stay on this page instead of going to the pages that need an account.
 */
export default function DemoDashboard() {
  const [view, setView] = useState<DemoView>('student');
  const [role, setRole] = useState<Role>('student');

  const show = (next: DemoView) => {
    if (next === 'student' || next === 'parent') setRole(next);
    setView(next);
    // Another view starts at its beginning: drop the student dashboard's open tab from the address.
    if (location.search) history.replaceState(null, '', location.pathname);
    scrollTo({ top: 0, behavior: 'instant' });
  };

  // /demo#parent, /demo#teacher and /demo#reports open on that view.
  useEffect(() => {
    const read = () => {
      const hash = location.hash.slice(1);
      if (isView(hash)) show(hash);
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  function keepInDemo(e: MouseEvent) {
    const link = (e.target as Element).closest('a');
    const page = link?.getAttribute('href')?.match(/^\/(\w+)\/?$/)?.[1] ?? '';
    if (!isView(page)) return;
    e.preventDefault();
    show(page);
  }

  return (
    <div className="qs-app" data-paper={PAPER[view] ?? 'math'}>
      <SiteHeader />
      <AppBarView
        items={[
          { label: 'Overview', current: view === 'student' || view === 'parent', go: () => show(role) },
          { label: 'Reports', current: view === 'reports', go: () => show('reports') },
          { label: 'Teacher', current: view === 'teacher', go: () => show('teacher') },
        ]}
        role={role}
        onRole={show}
      />
      <main id="main" className="qs-wrap pb-20 pt-8 sm:pt-10">
        <p className="mb-8">
          <strong>Demo dashboard.</strong> It’s sample data, so click anything. Nothing is saved.
          {IS_LIVE && <>{' '}<Link href="/signup" className="qs-link">Create a free account</Link></>}
        </p>
        <DemoSessionProvider>
          <DemoRoleProvider role={role} onRole={show} onCapture={() => {
            // The student uploads inside their dashboard; a parent gets the upload page.
            if (role === 'student') {
              setView('student');
              showStudentTab('upload');
            } else show('upload');
          }} onClose={() => show(role)}>
            <div onClickCapture={keepInDemo}>
              {view === 'student' && <Suspense><StudentDashboard /></Suspense>}
              {view === 'parent' && <ParentDashboard />}
              {view === 'teacher' && <TeacherDashboard />}
              {view === 'reports' && <ReportsDashboard />}
              {view === 'upload' && <CaptureModal />}
            </div>
          </DemoRoleProvider>
        </DemoSessionProvider>
      </main>
      <SiteFooter />
    </div>
  );
}
