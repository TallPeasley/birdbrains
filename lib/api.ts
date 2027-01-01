import type { KeepDays } from '@/lib/keep';
import type { TouchPoint } from '@/lib/attribution';
import type {
  ApiClass,
  ClassroomBetaStatus,
  ClassroomClass,
  ClassroomCourse,
  ClassroomStudentWork,
  ClassroomCoursework,
  ClassroomImportResult,
  LmsProviderId,
  LmsProviderStatus,
  LmsSchoolStatus,
  LmsSyncResult,
  PlanTier,
  RosterStudent,
  ProgressReport,
  CohortReport,
  ApiUploadTicket,
  ApiPhoneUpload,
  ApiPhoneUploadLink,
  CreatePhoneUpload,
  ApiUsage,
  BillingPrice,
  ParentProjectionSummary,
  Stage2GradingAndAffectOutput,
  PillarTally,
  SubmissionIngestionPayload,
  ApiBatch,
  ApiSavedWork,
  DiagnosisCheck,
  DiagnosisFormInfo,
  DiagnosisList,
  UserProfile,
  WS_3STAGE_V1,
} from '@/types/birdBrains';

/** Base URL of the Quark API. When unset the app runs on demo data only. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
/** How many gradings the API sends at a time. */
export const GRADINGS_PAGE = 50;
export const IS_LIVE = API_URL !== '';

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string,
    /** Upload failure code (see lib/uploadErrors.ts), when the API sent one. */
    public code?: number,
    /** The earlier upload, when this photo was sent before (code 108). */
    public submissionId?: string,
  ) {
    super(detail);
  }
}

type Attribution = { first?: TouchPoint; last?: TouchPoint };

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  return send<T>(path, { Authorization: `Bearer ${token}` }, init);
}

async function send<T>(path: string, auth: Record<string, string>, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...(init?.headers ?? {}), ...auth },
    });
  } catch {
    throw new ApiError(0, 'Could not reach Quark. Check your connection and try again.');
  }
  if (!res.ok) {
    let detail = res.statusText;
    let code: number | undefined;
    let submissionId: string | undefined;
    try {
      const body = await res.json();
      if (typeof body.code === 'number') code = body.code;
      if (typeof body.submissionId === 'string') submissionId = body.submissionId;
      if (typeof body.detail === 'string') detail = body.detail;
      else if (Array.isArray(body.detail)) detail = 'Some of the details entered are not valid.';
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, detail, code, submissionId);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export interface ProcessResult {
  submission: SubmissionIngestionPayload;
  grading: Stage2GradingAndAffectOutput | null;
}

/** Calls made by a phone that scanned a QR code: no sign-in, only the link's secret. */
export const phoneApi = {
  get: (sessionId: string, secret: string) =>
    send<ApiPhoneUpload>(`/phone/${encodeURIComponent(sessionId)}`, { 'X-Upload-Token': secret }),
  /** Sends the photos and waits while they are read and graded (about a minute). */
  send: (sessionId: string, secret: string, files: File[], sharpnessScore?: number) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    if (sharpnessScore !== undefined) form.set('sharpnessScore', String(sharpnessScore));
    return send<ApiPhoneUpload>(`/phone/${encodeURIComponent(sessionId)}/photos`, { 'X-Upload-Token': secret }, {
      method: 'POST',
      body: form,
    });
  },
};

export const api = {
  /** Make a phone camera link for a QR code (15 minutes, one upload). */
  createPhoneUpload: (t: string, body: CreatePhoneUpload) => request<ApiPhoneUploadLink>('/phone-uploads', t, json(body)),
  /** The computer that made the link checks whether the phone has sent photos. */
  phoneUpload: (t: string, sessionId: string) => request<ApiPhoneUpload>(`/phone-uploads/${sessionId}`, t),
  /** Turn a phone link off (the upload window was closed). */
  cancelPhoneUpload: (t: string, sessionId: string) =>
    request<void>(`/phone-uploads/${sessionId}`, t, { method: 'DELETE' }),
  me: (t: string) => request<UserProfile>('/me', t),
  register: (
    t: string,
    body: { role: 'student' | 'parent' | 'teacher'; name: string; course?: string; birthMonth?: string; agreed: boolean; attribution?: Attribution },
  ) => request<UserProfile>('/me', t, json(body)),
  /** One anonymous visit a day, only after the visitor allowed cookies (lib/attribution.ts). */
  recordVisit: (body: { visitorId: string; touch: TouchPoint }) => send<void>('/attribution/visit', {}, json(body)),
  recordClick: (body: { touch: TouchPoint; consented: boolean }) => send<void>('/attribution/click', {}, json(body)),
  /** Can a free-month code still be used? */
  offer: (code: string) => send<{ status: 'open' | 'ended' | 'unknown' }>(`/offers/${encodeURIComponent(code)}`, {}),
  startFreeMonth: (t: string, code: string) => request<UserProfile>('/me/free-month', t, json({ code })),
  linkChild: (t: string, linkCode: string) => request<UserProfile>('/me/children', t, json({ linkCode })),
  /** A parent sets up a child with no sign-in of their own, and agrees for them. */
  addChild: (t: string, name: string, course: string) =>
    request<UserProfile>('/me/children/new', t, json({ name, course, consent: true })),
  updateChild: (t: string, studentId: string, name: string, course: string) =>
    request<UserProfile>(`/me/children/${studentId}`, t, { ...json({ name, course }), method: 'PATCH' }),
  /** Form fields: category, message, page, files (up to 4 screenshots). */
  reportBug: (t: string, form: FormData) =>
    request<{ reportId: string; screenshots: number }>('/bug-reports', t, { method: 'POST', body: form }),
  createSubmission: (t: string, form: FormData) =>
    request<SubmissionIngestionPayload>('/submissions', t, { method: 'POST', body: form }),
  getSubmission: (t: string, id: string) => request<SubmissionIngestionPayload>(`/submissions/${id}`, t),
  processSubmission: (t: string, id: string) =>
    request<ProcessResult>(`/submissions/${id}/process`, t, { method: 'POST' }),
  /** Move a checked page to another subject and check it again. ``grading`` is null when it can't be read as that subject. */
  changeSubject: (t: string, id: string, subject: string) =>
    request<ProcessResult>(`/submissions/${id}/subject`, t, json({ subject })),
  /** Slides or textbook pages. Form fields: studentId, uploadMode, unitTopic, files (course optional). */
  createBatch: (t: string, form: FormData) =>
    request<ApiBatch>('/submissions/batch', t, { method: 'POST', body: form }),
  /** Reads the files and writes the practice set or hints (synchronous, about 20 to 60 s). */
  processBatch: (t: string, id: string) => request<ApiBatch>(`/submissions/batch/${id}/process`, t, { method: 'POST' }),
  getBatch: (t: string, id: string) => request<ApiBatch>(`/submissions/batch/${id}`, t),
  /** Keep files in a binder without a check. Never counted. Form fields: files, subject, title. */
  saveWork: (t: string, studentId: string, form: FormData) =>
    request<ApiSavedWork>(`/students/${studentId}/saved`, t, { method: 'POST', body: form }),
  /** Everything saved without a check, newest first. */
  savedWork: (t: string, studentId: string) => request<ApiSavedWork[]>(`/students/${studentId}/saved`, t),
  savedFile: async (t: string, savedId: string, index: number): Promise<Blob> => {
    const res = await fetch(`${API_URL}/saved/${savedId}/files/${index}`, { headers: { Authorization: `Bearer ${t}` } });
    if (!res.ok) throw new ApiError(res.status, 'This file could not be opened.');
    return res.blob();
  },
  /** Rename saved work, move it to another subject's binder, or change how long it is kept. */
  updateSaved: (t: string, savedId: string, body: { title?: string; subject?: string; keepDays?: KeepDays }) =>
    request<ApiSavedWork>(`/saved/${savedId}`, t, { ...json(body), method: 'PATCH' }),
  deleteSaved: (t: string, savedId: string) => request<void>(`/saved/${savedId}`, t, { method: 'DELETE' }),
  /** How long the photos of a checked page are kept, from today. */
  keepPhotos: (t: string, submissionId: string, keepDays: KeepDays) =>
    request<SubmissionIngestionPayload>(`/submissions/${submissionId}/files`, t, { ...json({ keepDays }), method: 'PATCH' }),
  /** Delete the photos of a checked page. Its result stays. */
  deletePhotos: (t: string, submissionId: string) => request<void>(`/submissions/${submissionId}/files`, t, { method: 'DELETE' }),
  /** Slides and textbook batches, newest first (max 200). */
  studentBatches: (t: string, studentId: string) => request<ApiBatch[]>(`/students/${studentId}/batches`, t),
  latestGrading: (t: string, studentId: string) =>
    request<Stage2GradingAndAffectOutput>(`/students/${studentId}/gradings/latest`, t),
  /** Checked work, newest first, 50 at a time (GRADINGS_PAGE). `skip` reads further back. */
  gradings: (t: string, studentId: string, skip = 0) =>
    request<Stage2GradingAndAffectOutput[]>(`/students/${studentId}/gradings?skip=${skip}`, t),
  /** Quirks and antiquirks per pillar over every upload (all six pillars). */
  quirks: (t: string, studentId: string) => request<PillarTally[]>(`/students/${studentId}/quirks`, t),
  /** Testing accounts: grade an earlier upload again with the current grader. Replaces its old result. */
  regrade: (t: string, submissionId: string) =>
    request<ProcessResult>(`/submissions/${submissionId}/regrade`, t, { method: 'POST' }),
  /** Add photos of the same page (a clearer re-shoot, or close-ups of single questions).
   *  The page is read again from all its photos and the result is replaced. No new upload is used. */
  addPhotos: (t: string, submissionId: string, files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return request<ProcessResult>(`/submissions/${submissionId}/photos`, t, { method: 'POST', body: form });
  },
  worksheet: (t: string, gradingId: string) => request<WS_3STAGE_V1>(`/gradings/${gradingId}/worksheet`, t),
  /** Make the practice worksheet now instead of overnight (every plan). Returns the worksheet; ~30 s.
   *  502 WORKSHEET_NOT_MADE if it didn't pass the checks (it stays queued for the night). */
  generateWorksheet: (t: string, gradingId: string) =>
    request<WS_3STAGE_V1>(`/gradings/${gradingId}/worksheet/generate`, t, { method: 'POST' }),
  /** Add the 8-problem practice set (section D) to a ready worksheet that has none. "Make it now"
   *  answers with sections A-C first (~10 s); this fills in D (~10-20 s). Returns the whole worksheet.
   *  502 PRACTICE_NOT_MADE if the set didn't pass the checks. */
  generatePracticeSet: (t: string, gradingId: string) =>
    request<WS_3STAGE_V1>(`/gradings/${gradingId}/worksheet/practice`, t, { method: 'POST' }),
  parentSummary: (t: string, studentId: string) =>
    request<ParentProjectionSummary>(`/students/${studentId}/parent-summary`, t),
  /**
   * Chrome extension upload, step 1: a one-time link (15 minutes). Step 2: PUT the raw image
   * bytes to API_URL + uploadUrl with no Authorization header; the response is the submission.
   */
  createUpload: (
    t: string,
    body: { studentId: string; course: string; unitTopic: string; sharpnessScore: number },
  ) => request<ApiUploadTicket>('/uploads', t, json(body)),
  /** The worksheet as a PDF (once the worksheet is ready). Use URL.createObjectURL to download. */
  worksheetPdf: async (t: string, gradingId: string): Promise<Blob> => {
    const res = await fetch(`${API_URL}/gradings/${gradingId}/worksheet.pdf`, {
      headers: { Authorization: `Bearer ${t}` },
    });
    if (!res.ok) throw new ApiError(res.status, 'The worksheet PDF is not available yet.');
    return res.blob();
  },
  /** Premium and Max prices (public). configured false = online upgrades are off. Amounts are in cents. */
  billingPrice: () => send<BillingPrice>('/billing/price', {}),
  /** Subscribe to Premium or Max. A new subscriber gets the Stripe Checkout URL (send the browser
   *  there); an account that already pays is switched in place and gets { switched: true }. */
  startCheckout: (t: string, plan: 'premium' | 'max' = 'premium') =>
    request<{ url?: string; switched?: boolean }>('/billing/checkout', t, json({ plan })),
  /** Manage or cancel the subscription: returns the Stripe portal URL. 404 NO_SUBSCRIPTION if never subscribed. */
  billingPortal: (t: string) => request<{ url: string }>('/billing/portal', t, { method: 'POST' }),
  /** Google Classroom (Max accounts). */
  classroomStatus: (t: string) =>
    request<{ configured: boolean; plan: PlanTier; connected: boolean; beta: ClassroomBetaStatus }>('/classroom/status', t),
  /** Returns Google's consent URL; Google returns the teacher to /teacher?classroom=connected|failed. */
  /** Sign up to test Google Classroom with the Google email used for Classroom. */
  classroomBetaJoin: (t: string, googleEmail: string) =>
    request<{ beta: ClassroomBetaStatus; googleEmail: string }>('/classroom/beta', t, json({ googleEmail })),
  /** Students: their own Classroom classes and assignments (grades, instructions, rubric). */
  classroomMyCourses: (t: string) => request<ClassroomCourse[]>('/classroom/my/courses', t),
  classroomMyWork: (t: string, courseId: string) =>
    request<ClassroomStudentWork[]>(`/classroom/my/courses/${encodeURIComponent(courseId)}/work`, t),
  classroomConnect: (t: string) => request<{ url: string }>('/classroom/connect', t, { method: 'POST' }),
  classroomDisconnect: (t: string) => request<void>('/classroom', t, { method: 'DELETE' }),
  classroomCourses: (t: string) => request<ClassroomCourse[]>('/classroom/courses', t),
  classroomCoursework: (t: string, courseId: string) =>
    request<ClassroomCoursework[]>(`/classroom/courses/${courseId}/coursework`, t),
  /** Classes already copied from Classroom: students, assignments and grades. */
  classroomClasses: (t: string) => request<ClassroomClass[]>('/classroom/classes', t),
  /** Copies (or brings up to date) a whole class. No files are read. */
  classroomImportClass: (t: string, courseId: string, course: string) =>
    request<ClassroomClass>(`/classroom/courses/${courseId}/import`, t, json({ course })),
  /** Imports handed-in photos and PDF scans as submissions (ungraded). Then call processSubmission for each. */
  classroomImport: (t: string, courseId: string, workId: string, body: { course: string; unitTopic: string }) =>
    request<ClassroomImportResult>(`/classroom/courses/${courseId}/coursework/${workId}/import`, t, json(body)),
  classroomSync: (t: string, courseId: string, workId: string, submissionIds?: string[]) =>
    request<LmsSyncResult>(`/classroom/courses/${courseId}/coursework/${workId}/sync`, t, json({ submissionIds })),
  /** Multi-LMS (Brightspace, Canvas, Microsoft Teams for Education, plus Google Classroom status). */
  lmsProviders: (t: string) => request<LmsProviderStatus[]>('/lms/providers', t),
  lmsConnect: (t: string, provider: Exclude<LmsProviderId, 'google_classroom'>, instanceUrl?: string) =>
    request<{ url: string | null; school?: LmsSchoolStatus | null }>(
      `/lms/${provider}/connect`,
      t,
      json({ instanceUrl: instanceUrl || null }),
    ),
  lmsDisconnect: (t: string, provider: Exclude<LmsProviderId, 'google_classroom'>) =>
    request<void>(`/lms/${provider}`, t, { method: 'DELETE' }),
  lmsCourses: (t: string, provider: Exclude<LmsProviderId, 'google_classroom'>) =>
    request<ClassroomCourse[]>(`/lms/${provider}/courses`, t),
  lmsAssignments: (t: string, provider: Exclude<LmsProviderId, 'google_classroom'>, courseId: string) =>
    request<ClassroomCoursework[]>(`/lms/${provider}/courses/${encodeURIComponent(courseId)}/assignments`, t),
  lmsImport: (
    t: string,
    provider: Exclude<LmsProviderId, 'google_classroom'>,
    courseId: string,
    workId: string,
    body: { course: string; unitTopic: string },
  ) =>
    request<ClassroomImportResult>(
      `/lms/${provider}/courses/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(workId)}/import`,
      t,
      json(body),
    ),
  lmsSync: (
    t: string,
    provider: Exclude<LmsProviderId, 'google_classroom'>,
    courseId: string,
    workId: string,
    submissionIds?: string[],
  ) =>
    request<LmsSyncResult>(
      `/lms/${provider}/courses/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(workId)}/sync`,
      t,
      json({ submissionIds }),
    ),
  /** School LMS SSO (Brightspace, Canvas, Microsoft). */
  lmsSsoConnect: (provider: Exclude<LmsProviderId, 'google_classroom'>, instanceUrl?: string) =>
    fetch(`${API_URL}/auth/lms/${provider}/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instanceUrl: instanceUrl || null }),
    }).then(async (r) => {
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new ApiError(r.status, body.detail || 'SSO start failed');
      }
      return r.json() as Promise<{ url: string }>;
    }),
  teacherStudents: (t: string) => request<RosterStudent[]>('/teacher/students', t),
  /** A teacher adds a student who has an account, with the link code from the student's home page. */
  addRosterStudent: (t: string, linkCode: string) =>
    request<RosterStudent[]>('/teacher/students', t, json({ linkCode })),
  removeRosterStudent: (t: string, studentId: string) =>
    request<RosterStudent[]>(`/teacher/students/${studentId}`, t, { method: 'DELETE' }),
  /** Testing accounts only: switch view (role) and plan on the fly. */
  testerView: (t: string, body: { role?: 'student' | 'parent' | 'teacher'; plan?: PlanTier }) =>
    request<UserProfile>('/me/tester-view', t, json(body)),
  /** Results over time for one student (student, linked parent or their teacher). */
  progress: (t: string, studentId: string) => request<ProgressReport>(`/students/${studentId}/progress`, t),
  /** Class overview for a Max teacher. 402 MAX_ONLY on other plans. */
  teacherReport: (t: string, googleCourseId?: string) =>
    request<CohortReport>(`/teacher/report${googleCourseId ? `?googleCourseId=${encodeURIComponent(googleCourseId)}` : ''}`, t),
  /** Plan and AI checks left this month. A 402 FREE_LIMIT_REACHED on upload means remaining hit 0. */
  usage: (t: string, studentId: string) => request<ApiUsage>(`/students/${studentId}/usage`, t),
  updateProfile: (t: string, name: string, course?: string) =>
    request<UserProfile>('/me', t, { ...json(course ? { name, course } : { name }), method: 'PATCH' }),
  myClasses: (t: string) => request<ApiClass[]>('/me/classes', t),
  joinClass: (t: string, joinCode: string) => request<ApiClass[]>('/me/classes', t, json({ joinCode })),
  leaveClass: (t: string, classId: string) => request<ApiClass[]>(`/me/classes/${classId}`, t, { method: 'DELETE' }),
  /** Diagnosis mode (testing accounts only): score a page of writing on a form. Form fields: studentId, formId, label, files. */
  diagnosisForms: (t: string) => request<DiagnosisFormInfo[]>('/diagnosis/forms', t),
  diagnose: (t: string, form: FormData) => request<DiagnosisCheck>('/diagnosis', t, { method: 'POST', body: form }),
  diagnosisChecks: (t: string, studentId: string) => request<DiagnosisList>(`/students/${studentId}/diagnosis`, t),
  setHandScores: (t: string, checkId: string, scores: Record<string, number>) =>
    request<DiagnosisCheck>(`/diagnosis/${checkId}/hand-scores`, t, { ...json({ scores }), method: 'PUT' }),
  deleteDiagnosis: (t: string, checkId: string) => request<void>(`/diagnosis/${checkId}`, t, { method: 'DELETE' }),
  /** Deletes the account; for a student, all of their data too. Confirm first, then sign out. */
  deleteMe: (t: string) => request<void>('/me', t, { method: 'DELETE' }),
  /** A student or a linked parent deletes everything stored for that student. */
  deleteStudentData: (t: string, studentId: string) =>
    request<void>(`/students/${studentId}`, t, { method: 'DELETE' }),
};
