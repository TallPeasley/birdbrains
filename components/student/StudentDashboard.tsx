'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { UploadCloud } from 'lucide-react';
import { showStudentTab, useRole } from '@/lib/roleContext';
import UploadDoor from '@/components/account/UploadDoor';
import AffectCard from '@/components/student/AffectCard';
import BatchResult, { demoBatch } from '@/components/student/BatchResult';
import ChangeSubject from '@/components/student/ChangeSubject';
import ClassroomPanel from '@/components/student/ClassroomPanel';
import Diagnosis, { formatWhen } from '@/components/student/Diagnosis';
import FixUpload from '@/components/student/FixUpload';
import BinderView, { Shelf, type RingMove } from '@/components/student/Binders';
import { Filed } from '@/components/student/Rings';
import HomeBoard from '@/components/student/HomeBoard';
import PillarCards from '@/components/student/PillarCards';
import StepDiagnostics from '@/components/student/StepDiagnostics';
import WorksheetViewer from '@/components/student/WorksheetViewer';
import { PillarQuirks, QuirkTracker } from '@/components/student/Quirks';
import SavedPage from '@/components/student/SavedPage';
import SaveWork from '@/components/student/SaveWork';
import QuirkCollection from '@/components/student/QuirkCollection';
import { latestBinder, makeBinders, savedSubject, shortSubject, type BinderPage } from '@/lib/binders';
import { download, pageFiles } from '@/lib/download';
import { longDay } from '@/lib/keep';
import demoBinders from '@/lib/demoBinders.json';
import { firstTimeQuirks, tallyFromGradings } from '@/lib/quirks';
import MakeWorksheetButton, { MAKEABLE } from '@/components/student/MakeWorksheetButton';
import { LoadError, Loading, useDashboardGate } from '@/components/DashboardStates';
import { DEMO_PRO_USAGE, UploadsLeftMeter } from '@/components/PlanUsageBanner';
import type { SubjectId } from '@/lib/curricula';
import { api, ApiError, GRADINGS_PAGE } from '@/lib/api';
import { demoPersonas, gradingOutput, worksheet as demoWorksheet } from '@/lib/mockData';
import { useSession } from '@/lib/session';
import { UPLOAD_ERRORS } from '@/lib/uploadErrors';
import type { UploadMode } from '@/lib/uploadModes';
import type { ApiBatch, ApiSavedWork, ApiUsage, PillarTally, Stage2GradingAndAffectOutput, WS_3STAGE_V1 } from '@/types/birdBrains';

const WORKSHEET_NOTES: Record<string, string> = {
  WORKSHEET_QUEUED: 'Your practice worksheet is ready to be made. Make it now, or it will be waiting for you tomorrow morning.',
  WORKSHEET_PENDING: 'Your practice worksheet is in tonight’s batch. Make it now if you don’t want to wait.',
  WORKSHEET_NOT_NEEDED: 'No mistakes to practise from this one. No worksheet needed!',
  WORKSHEET_NOT_OFFERED: 'Practice worksheets are only made for math so far. Your full check is in its binder.',
  WORKSHEET_FAILED: 'The last try at this worksheet did not pass our checks. Try making it again.',
};

const TABS = [
  ['home', 'Home'],
  ['upload', 'Upload'],
  ['results', 'Binders'],
  ['practice', 'Practice'],
  ['quirks', 'Quirks'],
] as const;
type Tab = (typeof TABS)[number][0];

interface Data {
  studentId: string;
  history: Stage2GradingAndAffectOutput[];
  batches: ApiBatch[];
  saved: ApiSavedWork[];
  usage: ApiUsage | null;
  quirkRows: PillarTally[];
}

interface WorksheetState {
  gradingId: string;
  worksheet: WS_3STAGE_V1 | null;
  note: string;
  /** Not made yet, and the student can make it now instead of overnight. */
  canMake?: boolean;
}

/** Sample uploads for the demo: the sample result, dated over the last few weeks. */
const DEMO_MATH: Stage2GradingAndAffectOutput[] = [2, 6, 19].map((daysAgo, i) => ({
  ...gradingOutput,
  gradingId: `demo-${i}`,
  gradedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
  pillarQuirks: (gradingOutput.pillarQuirks ?? []).map((p, j) => (p.pillar === 'TST' ? { ...p, status: 'NEUTRAL' as const } : (i + j) % 3 === 0 ? { ...p, status: 'QUIRK' as const } : p)),
  subject: 'math',
  worksheetStatus: 'READY',
}));
/** Pages for the other sample binders, made with the test grader. */
const DEMO_HISTORY: Stage2GradingAndAffectOutput[] = [
  ...DEMO_MATH,
  ...(demoBinders as unknown as Stage2GradingAndAffectOutput[]).map((g, i) => ({
    ...g, gradingId: `demo-more-${i}`, gradedAt: new Date(Date.now() - (4 + i * 5) * 86_400_000).toISOString(),
  })),
];
const demoSaved = (n: number, daysAgo: number, course: string, title: string, file: string): ApiSavedWork => ({
  savedId: `demo-saved-${n}`, studentId: demoPersonas.student.id, course, title,
  savedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(), files: [{ name: file, mimeType: 'application/pdf', bytes: 240_000 }],
});
const DEMO_SAVED: ApiSavedWork[] = [
  demoSaved(1, 3, 'MPM2D', 'Unit 2 notes: vertex form', 'unit-2-notes.pdf'),
  demoSaved(2, 9, 'on.g10.english', 'Essay outline', 'essay-outline.pdf'),
  demoSaved(3, 240, 'MTH1W', 'Linear relations test, marked', 'linear-test.pdf'),
  demoSaved(4, 262, 'MTH1W', 'Polynomials review sheet', 'polynomials.pdf'),
];
const DEMO_DATA: Data = {
  studentId: demoPersonas.student.id,
  history: DEMO_HISTORY,
  batches: [demoBatch('SLIDES_DECK', '', 2)],
  saved: DEMO_SAVED,
  usage: DEMO_PRO_USAGE,
  quirkRows: tallyFromGradings(DEMO_HISTORY),
};

/**
 * The student dashboard: one screen with tabs. Home shows everything at a glance with uploading first; a finished
 * upload opens its diagnosis in its subject's binder. The tab, the binder and the open page are in the address
 * (?tab=results&binder=math, ?tab=results&upload=…; "results" is the Binders tab, kept so older links work).
 */
export default function StudentDashboard() {
  const { live, profile, activeStudentId, getToken, dataVersion } = useSession();
  const { openCapture, openCaptureMode } = useRole();
  const gate = useDashboardGate('student');
  const params = useSearchParams();
  const tab: Tab = TABS.find(([id]) => id === params.get('tab'))?.[0] ?? 'home';
  const openId = params.get('upload');
  const binderId = params.get('binder');

  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [ws, setWs] = useState<WorksheetState | null>(null);
  /** The upload that was just checked: its diagnosis opens out once. */
  const [fresh, setFresh] = useState<string | null>(null);
  /** Finished while the student was on another tab. */
  const [readyId, setReadyId] = useState<string | null>(null);
  const [picked, setPicked] = useState<File[] | undefined>(undefined);
  /** Set while the Upload tab is saving work without a check. */
  const [saving, setSaving] = useState<{ files?: File[]; subject?: SubjectId } | null>(null);
  /** The binder was just taken off the shelf, so its cover swings open. */
  const [swing, setSwing] = useState(false);
  /** A page going into or coming out of the rings. */
  const [move, setMove] = useState<RingMove | null>(null);
  const [demoData, setDemoData] = useState(DEMO_DATA);
  const [uploading, setUploading] = useState<'idle' | 'busy' | 'stopped'>('idle');
  const tabRef = useRef(tab);
  tabRef.current = tab;

  useEffect(() => {
    if (!live || !activeStudentId) return;
    let cancelled = false;
    setError('');
    (async () => {
      const token = await getToken();
      const [history, usage, quirks, batches, saved] = await Promise.all([
        api.gradings(token, activeStudentId),
        api.usage(token, activeStudentId).catch(() => null),
        api.quirks(token, activeStudentId).catch(() => null),
        api.studentBatches(token, activeStudentId).catch(() => [] as ApiBatch[]),
        api.savedWork(token, activeStudentId),
      ]);
      // Lifetime counts from the API; if that fails, count the uploads loaded here.
      if (!cancelled) setLoaded({ studentId: activeStudentId, history, usage, batches, saved, quirkRows: quirks ?? tallyFromGradings(history) });
      // Years of work come 50 pages at a time; the rest fills in behind the newest. A failure leaves what is here.
      for (let page = history, all = history; page.length === GRADINGS_PAGE && !cancelled;) {
        page = await api.gradings(token, activeStudentId, all.length).catch(() => []);
        all = [...all, ...page];
        const older = page;
        if (!cancelled) setLoaded((d) => d && { ...d, history: [...d.history, ...older.filter((g) => !d.history.some((h) => h.gradingId === g.gradingId))] });
      }
    })().catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Something went wrong.');
    });
    return () => {
      cancelled = true;
    };
  }, [live, activeStudentId, getToken, dataVersion, attempt]);

  // Another child's data never shows while the next one's is loading.
  const data = !live ? demoData : loaded?.studentId === activeStudentId ? loaded : null;
  const history = data?.history ?? [];
  const openBatch = data?.batches.find((b) => b.batchId === openId);
  const openSaved = data?.saved.find((w) => w.savedId === openId);
  const grading = history.find((g) => g.gradingId === openId) ?? history[0];
  const sheetFor = grading?.gradingId;

  // The practice worksheet of whichever upload is open.
  useEffect(() => {
    if (!live || !sheetFor) return;
    let cancelled = false;
    (async () => {
      const next: WorksheetState = { gradingId: sheetFor, worksheet: null, note: '' };
      try {
        next.worksheet = await api.worksheet(await getToken(), sheetFor);
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 404) throw err;
        // Worksheets are on every plan; WORKSHEET_PRO_ONLY (older Free gradings) can be made now too.
        next.note = WORKSHEET_NOTES[err.detail] ?? WORKSHEET_NOTES.WORKSHEET_QUEUED;
        next.canMake = MAKEABLE.has(err.detail.replace(/^WORKSHEET_/, ''));
      }
      if (!cancelled) setWs(next);
    })().catch(() => {
      if (!cancelled) setWs({ gradingId: sheetFor, worksheet: null, note: WORKSHEET_NOTES.WORKSHEET_FAILED });
    });
    return () => {
      cancelled = true;
    };
  }, [live, sheetFor, getToken]);

  const show = useCallback((next: Tab, uploadId?: string, binder?: string) => {
    showStudentTab(next, uploadId, binder);
    setReadyId((id) => (id && id === uploadId ? null : id));
    // Keep the tabs in view when the last tab was scrolled down.
    const top = document.getElementById('student-tabs');
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
  }, []);

  const onDone = useCallback((done: Stage2GradingAndAffectOutput) => {
    const id = live ? done.gradingId : DEMO_HISTORY[0].gradingId;
    // Shown at once from the answer in hand; the refresh behind it fills in counts and quirks.
    if (live) {
      setLoaded((d) => d && { ...d, history: [done, ...d.history.filter((g) => g.gradingId !== id)] });
    }
    setPicked(undefined);
    setFresh(id);
    if (tabRef.current === 'upload') show('results', id);
    else setReadyId(id);
  }, [live, show]);

  const setSavedWork = useCallback((change: (all: ApiSavedWork[]) => ApiSavedWork[]) => {
    if (live) setLoaded((d) => d && { ...d, saved: change(d.saved) });
    else setDemoData((d) => ({ ...d, saved: change(d.saved) }));
  }, [live]);

  const onExit = useCallback((batchId?: string) => {
    setPicked(undefined);
    show(batchId ? 'results' : 'home', batchId);
  }, [show]);

  if (live && gate) return gate;
  if (!data) {
    return error
      ? <LoadError title="We couldn’t load your results" message={error} onRetry={() => setAttempt((n) => n + 1)} />
      : <Loading variant="student" />;
  }

  const own = !live || profile?.role === 'student';
  const first = (live ? (own ? profile?.name : '') : demoPersonas.student.name)?.split(' ')[0];
  const subjects = [...new Set(history.map((g) => g.subject ?? 'math'))];
  const sheet: WorksheetState | null = !live
    ? { gradingId: grading.gradingId, worksheet: demoWorksheet, note: '' }
    : ws && ws.gradingId === sheetFor ? ws : null;
  const course = live ? (profile?.studentId === activeStudentId ? profile?.course : profile?.children?.find((c) => c.studentId === activeStudentId)?.course) : null;
  const binders = makeBinders(history, data.batches, data.saved, course);
  const currentId = openBatch?.batchId ?? openSaved?.savedId ?? grading?.gradingId ?? data.batches[0]?.batchId;
  // The binder of the open page, else the one asked for, else the one used last.
  const binder = (openId && binders.find((b) => b.pages.some((p) => p.id === currentId))) || binders.find((b) => b.subject === binderId) || latestBinder(binders);
  const openBinder = (subject: string, opening = false) => {
    setSwing(opening);
    setMove(null);
    show('results', undefined, subject);
  };
  const ring = (kind: RingMove['kind'], title: string, note: string, id?: string) => setMove((m) => ({ kind, title, note, id, n: (m?.n ?? 0) + 1 }));
  const takeOut = async (pages: BinderPage[]) => {
    const title = pages.length === 1 ? pages[0].title : `${pages.length} pages`;
    if (!live) {
      ring('out', title, 'These are sample pages, so there is no file to download. Yours would download now.');
      return;
    }
    const { files, missing } = await pageFiles(await getToken(), pages, data.saved, history);
    if (!files.length) throw new Error(`${missing === 1 ? 'That photo is' : 'Those photos are'} no longer stored, so there is nothing to download.`);
    await download(files, `${binder!.name} binder`);
    ring('out', title, `Downloaded ${files.length === 1 ? files[0].name : `${files.length} files`}. ${missing ? `${missing === 1 ? '1 page has' : `${missing} pages have`} no photo stored any more.` : 'The originals are still in your binder.'}`);
  };
  const shownBatch = openBatch ?? (grading ? undefined : data.batches[0]);
  const startUpload = () => {
    setPicked(undefined);
    setSaving(null);
    openCapture();
  };
  const startSaving = (files?: File[], subject?: SubjectId) => {
    setSaving({ files, subject });
    show('upload');
  };
  const mountUpload = tab === 'upload' || uploading !== 'idle';

  const nothingYet = (
    <section className="qs-blank">
      <h2>Nothing here yet</h2>
      <p>Upload a photo of your handwritten work and it shows up here.</p>
      <button type="button" onClick={startUpload} className="btn btn-lg btn-primary"><UploadCloud className="h-5 w-5" aria-hidden /> Upload work</button>
    </section>
  );

  return (
    <div>
      <div className="qs-dashhead">
        <h1>{first ? `Hi ${first}` : 'Student dashboard'}</h1>
        {tab !== 'upload' && (
          <button type="button" onClick={startUpload} className="btn btn-lg btn-primary">
            <UploadCloud className="h-5 w-5" aria-hidden /> Upload work
          </button>
        )}
      </div>
      <Tabs tab={tab} onTab={(next) => {
        if (next === 'upload') return startUpload();
        setSwing(next === 'results');
        setMove(null);
        show(next);
      }} />

      {tab !== 'upload' && uploading !== 'idle' && (
        <p role="status" className="qs-uploadnote">
          <span>{uploading === 'busy' ? 'Your upload is still being checked.' : 'Your upload stopped and needs a look.'}</span>
          <button type="button" onClick={() => show('upload')} className="btn btn-sm btn-secondary">Go to the upload</button>
        </p>
      )}
      {readyId && (
        <p role="status" className="qs-uploadnote">
          <span>Your diagnosis is ready.</span>
          <button type="button" onClick={() => show('results', readyId)} className="btn btn-sm btn-primary">Open it</button>
        </p>
      )}

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="qs-panel">
        {/* Stays on the page while an upload is running, so another tab can be read meanwhile. */}
        {tab === 'upload' && (
          <div role="group" aria-label="What do you want to do?" className="qs-choice">
            <button type="button" aria-pressed={!saving} onClick={() => setSaving(null)}><strong>Check my work</strong><span>Find the step that went wrong. Uses one AI check.</span></button>
            <button type="button" aria-pressed={Boolean(saving)} onClick={() => setSaving((s) => s ?? {})}><strong>Just save it</strong><span>Keep it in a binder. No limit.</span></button>
          </div>
        )}
        {tab === 'upload' && saving && (
          <SaveWork
            studentId={data.studentId}
            course={course}
            subject={saving.subject}
            initialFiles={saving.files}
            onSaved={(w) => {
              setSavedWork((all) => [w, ...all]);
              setSaving(null);
              openBinder(savedSubject(w), true);
              ring('in', w.title, `Saved to your ${shortSubject(savedSubject(w))} binder.${w.deleteOn ? ` Quark deletes it on ${longDay(w.deleteOn)}.` : ''}`, w.savedId);
            }}
            onCancel={() => {
              setSaving(null);
              show('home');
            }}
          />
        )}
        {mountUpload && (
          <div hidden={tab !== 'upload' || Boolean(saving)}>
            <UploadDoor initialFiles={picked} onDone={onDone} onExit={onExit} onStatus={setUploading} />
          </div>
        )}

        {tab === 'home' && (
          <>
            <HomeBoard
              history={history}
              binders={binders}
              usage={data.usage}
              live={live}
              practice={grading ? { ready: Boolean(sheet?.worksheet), line: sheet ? (sheet.worksheet?.title ?? sheet.note) : 'Loading your practice worksheet…' } : null}
              onSave={(files) => startSaving(files)}
              onFiles={(files) => {
                setSaving(null);
                setPicked(files);
                openCapture();
              }}
              onMode={(mode: UploadMode) => {
                setSaving(null);
                setPicked(undefined);
                openCaptureMode(mode);
              }}
              onOpen={(id) => show('results', id)}
              onBinder={(subject) => openBinder(subject, true)}
              onTab={show}
            />
            <div className="mt-5 empty:hidden"><ClassroomPanel /></div>
          </>
        )}

        {tab === 'results' && binder && (!openId || !currentId) && (
          <div className="qs-binders-tab">
            <Shelf binders={binders} open={binder.subject} onOpen={(subject) => openBinder(subject, true)} />
            <BinderView
              key={binder.subject}
              binder={binder}
              swing={swing}
              move={move}
              onDownload={takeOut}
              onOpen={(id) => show('results', id)}
              onPractise={(id) => show('practice', id)}
              onSave={() => startSaving(undefined, binder.subject)}
              onUpload={() => {
                setSaving(null);
                setPicked(undefined);
                openCapture(undefined, binder.subject);
              }}
            />
          </div>
        )}
        {tab === 'results' && binder && openId && currentId && (
          <div className="qs-results">
            <nav aria-label={`Pages in your ${binder.name} binder`}>
              <button type="button" onClick={() => openBinder(binder.subject)} className="qs-boardlink">Back to {binder.name} binder</button>
              <ul>
                {binder.pages.map((u) => (
                  <li key={u.id}>
                    <button type="button" aria-current={u.id === currentId ? 'true' : undefined} onClick={() => show('results', u.id)}>
                      <strong className="truncate">{u.title}</strong>
                      <span className="tabular-nums">{u.result}</span>
                      <small>{formatWhen(u.when)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="min-w-0">
              {!openSaved && !shownBatch && fresh === grading.gradingId && <Filed key={fresh} binder={binder.name} paper={binder.paper} title={grading.topic || 'Your page'} />}
              {openSaved ? (
                <SavedPage
                  key={openSaved.savedId}
                  saved={openSaved}
                  binders={binders}
                  onChanged={(w) => setSavedWork((all) => all.map((x) => (x.savedId === w.savedId ? w : x)))}
                  onDeleted={() => {
                    openBinder(binder.subject);
                    ring('out', openSaved.title, `Deleted ${openSaved.title}.`);
                    setSavedWork((all) => all.filter((x) => x.savedId !== openSaved.savedId));
                  }}
                  onCheck={(files, subject) => {
                    setSaving(null);
                    setPicked(files);
                    openCapture(undefined, subject);
                  }}
                />
              ) : shownBatch ? (
                <BatchDetail batch={shownBatch} />
              ) : (
                <Diagnosis
                  key={grading.gradingId}
                  grading={grading}
                  fresh={fresh === grading.gradingId}
                  own={own}
                  newQuirks={firstTimeQuirks(history, grading.gradingId)}
                  onPractise={grading.worksheetStatus === 'NOT_NEEDED' || grading.worksheetStatus === 'NOT_OFFERED' ? undefined : () => show('practice', grading.gradingId)}
                  filed={live && own ? (
                    <ChangeSubject
                      grading={grading}
                      onChanged={(id) => {
                        setFresh(id);
                        show('results', id);
                        setAttempt((n) => n + 1);
                      }}
                    />
                  ) : undefined}
                  fix={live && own ? (
                    <FixUpload
                      submissionId={grading.submissionId}
                      onChanged={(id) => {
                        if (id) setFresh(id);
                        show('results', id);
                        setAttempt((n) => n + 1);
                      }}
                    />
                  ) : undefined}
                />
              )}
            </div>
          </div>
        )}

        {tab === 'practice' && (!grading ? nothingYet : (
          <div className="space-y-5">
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span>Made from <strong>{grading.topic || 'your upload'}</strong>{grading.gradedAt ? `, ${formatWhen(grading.gradedAt)}` : ''}</span>
              <button type="button" onClick={() => show('results', grading.gradingId)} className="qs-boardlink">See its diagnosis</button>
            </p>
            {!sheet ? (
              <p role="status">Loading your practice worksheet…</p>
            ) : sheet.worksheet ? (
              <WorksheetViewer worksheet={sheet.worksheet} steps={grading.stepDiagnostics} />
            ) : (
              <section className="card flex flex-wrap items-center gap-4 p-6">
                <p className="min-w-0 flex-1 basis-72">{sheet.note}</p>
                {sheet.canMake && (
                  <MakeWorksheetButton
                    gradingId={grading.gradingId}
                    onMade={(made) => setWs({ gradingId: grading.gradingId, worksheet: made, note: '' })}
                    className=""
                  />
                )}
              </section>
            )}
          </div>
        ))}

        {tab === 'quirks' && (history.length === 0 ? nothingYet : (
          <div className="space-y-6">
            <QuirkCollection history={history} />
            <QuirkTracker rows={data.quirkRows} own={own} subjects={subjects} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The dashboard's tabs. Arrow keys move between them. */
function Tabs({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = TABS.findIndex(([id]) => id === tab);
    const next = TABS[(at + step + TABS.length) % TABS.length][0];
    onTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div id="student-tabs" role="tablist" aria-label="Student dashboard" className="qs-tabs" onKeyDown={move}>
      {TABS.map(([id, label]) => (
        <button
          key={id}
          id={`tab-${id}`}
          type="button"
          role="tab"
          aria-selected={tab === id}
          aria-controls={tab === id ? `panel-${id}` : undefined}
          tabIndex={tab === id ? 0 : -1}
          onClick={() => onTab(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** A slides or textbook upload: its practice set or hints, or why there are none. */
function BatchDetail({ batch }: { batch: ApiBatch }) {
  const failed = batch.status === 'FAILED' ? UPLOAD_ERRORS[batch.failureCode ?? 900] : undefined;
  return (
    <article className="space-y-4">
      <header>
        <p className="text-slate-600">{batch.uploadMode === 'SLIDES_DECK' ? 'Practice from slides' : 'Textbook hints'} · {formatWhen(batch.uploadedAt)}</p>
        <h2 className="text-2xl sm:text-3xl">{batch.unitTopic}</h2>
      </header>
      {batch.status === 'READY' ? <BatchResult batch={batch} />
        : <p className="card p-5">{failed ? `${failed.message} ${failed.action}` : 'Still being read. Check back in a minute.'}</p>}
    </article>
  );
}

/**
 * The sample student (Alex) on the How it works page. Pure mock data, no session or API calls,
 * so it behaves the same on every build. Everything is open; every panel carries its plan.
 */
export function StudentDemo() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Student dashboard</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Hi {demoPersonas.student.name.split(' ')[0]}, here’s your latest diagnostic
          </h1>
        </div>
        <span className="boson-badge boson-badge--accent">Sample data</span>
      </header>
      <UploadsLeftMeter usage={DEMO_PRO_USAGE} compact />
      <PillarQuirks pillars={gradingOutput.pillarQuirks} heading="Your quirks and antiquirks on this upload" subject={gradingOutput.subject} own />
      <AffectCard grading={gradingOutput} />
      <PillarCards pillars={gradingOutput.pillarBreakdowns} subject={gradingOutput.subject} />
      <StepDiagnostics grading={gradingOutput} />
      <QuirkTracker rows={tallyFromGradings([gradingOutput])} own />
      <div id="practice-worksheet" className="scroll-mt-24" />
      <WorksheetViewer worksheet={demoWorksheet} steps={gradingOutput.stepDiagnostics} />
    </div>
  );
}
