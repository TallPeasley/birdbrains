'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { SubjectId } from '@/lib/curricula';
import type { UploadMode } from '@/lib/uploadModes';

export type Role = 'student' | 'parent';

/** Opening the upload window from a worksheet problem or a Google Classroom assignment:
 *  the upload remembers which one. */
export interface CaptureContext {
  worksheetGradingId?: string;
  /** A student's own Google Classroom assignment (beta). */
  classroomCourseId?: string;
  classroomWorkId?: string;
  /** Shown in the upload window and on the phone, e.g. "Section C: Find the distance…". */
  problem: string;
}

/** Show a tab of the student dashboard. The tab is in the address, so Back and shared links work. */
export function showStudentTab(tab: string, uploadId?: string, binder?: string) {
  const q = new URLSearchParams();
  if (tab !== 'home') q.set('tab', tab);
  if (uploadId) q.set('upload', uploadId);
  if (binder) q.set('binder', binder);
  const qs = q.toString();
  window.history.pushState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
}

interface RoleContextValue {
  role: Role;
  setRole: (role: Role, navigate?: boolean) => void;
  /** True on the upload page (/upload). */
  isCaptureOpen: boolean;
  /** What the upload page is for, when it was opened from a worksheet problem. */
  captureContext: CaptureContext | null;
  /** Go to the upload page (photos), remembering the worksheet problem or assignment if any. */
  openCapture: (context?: CaptureContext, subject?: SubjectId) => void;
  /** The binder an upload was started from: the form opens on that subject. */
  captureSubject: SubjectId | null;
  /** Which kind of upload the page opens on (photo, slides or textbook). */
  captureMode: UploadMode;
  /** Go to the upload page on a given mode (the student portal's action cards). */
  openCaptureMode: (mode: UploadMode) => void;
  /** Leave the upload page: back where the student came from, or their dashboard. */
  closeCapture: () => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [roleState, setRoleState] = useState<Role>(
    pathname.startsWith('/parent') ? 'parent' : 'student',
  );
  const [captureContext, setCaptureContext] = useState<CaptureContext | null>(null);
  const [captureMode, setCaptureMode] = useState<UploadMode>('WORKSHEET_PHOTO');
  const [captureSubject, setCaptureSubject] = useState<SubjectId | null>(null);

  // Keep the toggle honest when someone lands directly on a dashboard URL.
  const isCaptureOpen = pathname === '/upload' || pathname.startsWith('/upload/');

  const role: Role = pathname.startsWith('/parent')
    ? 'parent'
    : pathname.startsWith('/student')
      ? 'student'
      : roleState;

  const setRole = useCallback(
    (next: Role, navigate = true) => {
      setRoleState(next);
      // Client-side route change: no full page reload.
      if (navigate && pathname !== '/') router.push(`/${next}`);
    },
    [pathname, router],
  );

  // On the student dashboard, uploading is one of its tabs. Everywhere else it is the /upload page.
  const goUpload = useCallback(() => {
    if (/^\/student\/?$/.test(pathname)) showStudentTab('upload');
    else router.push('/upload');
  }, [pathname, router]);

  const value = useMemo(
    () => ({
      role,
      setRole,
      isCaptureOpen,
      captureContext,
      captureSubject,
      openCapture: (context?: CaptureContext, subject?: SubjectId) => {
        setCaptureSubject(typeof subject === 'string' ? subject : null);
        // Also used straight as an onClick handler, so ignore anything that isn't a context.
        setCaptureContext(context && typeof context === 'object' && 'problem' in context ? context : null);
        setCaptureMode('WORKSHEET_PHOTO');
        goUpload();
      },
      captureMode,
      openCaptureMode: (mode: UploadMode) => {
        setCaptureContext(null);
        setCaptureSubject(null);
        setCaptureMode(mode);
        goUpload();
      },
      closeCapture: () => {
        setCaptureContext(null);
        // Client-side history: back to the dashboard the upload was started from.
        if (window.history.length > 1) router.back();
        else router.push(`/${role}`);
      },
    }),
    [role, setRole, isCaptureOpen, captureContext, captureMode, captureSubject, router, goUpload],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

/** For the demo dashboard: the same choices, but they change what the page shows instead of going to another page. */
export function DemoRoleProvider({ role, onRole, onCapture, onClose, children }: {
  role: Role;
  onRole: (role: Role) => void;
  onCapture: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [captureContext, setCaptureContext] = useState<CaptureContext | null>(null);
  const [captureMode, setCaptureMode] = useState<UploadMode>('WORKSHEET_PHOTO');
  const open = (mode: UploadMode, context: CaptureContext | null) => {
    setCaptureContext(context);
    setCaptureMode(mode);
    onCapture();
  };
  const value: RoleContextValue = {
    role,
    setRole: onRole,
    isCaptureOpen: false,
    captureContext,
    captureMode,
    captureSubject: null,
    openCapture: (context) => open('WORKSHEET_PHOTO', context && typeof context === 'object' && 'problem' in context ? context : null),
    openCaptureMode: (mode) => open(mode, null),
    closeCapture: onClose,
  };
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
