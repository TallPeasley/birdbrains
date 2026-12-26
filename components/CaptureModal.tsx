'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  CopyCheck,
  FileText,
  ImagePlus,
  Presentation,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useRole } from '@/lib/roleContext';
import { analyzeImage, MIN_SHORT_EDGE, type ImageQualityResult } from '@/lib/imageQuality';
import { preparePhoto } from '@/lib/photoPrep';
import { codePillar, mistakeName, uniqueMistakes } from '@/lib/errorCodes';
import { PillarQuirkChips } from '@/components/student/Quirks';
import { pillarFor } from '@/lib/pillars';
import { parseCourse, uploadSubjects, type SubjectId } from '@/lib/curricula';
import { demoPersonas, gradingOutput as demoGrading } from '@/lib/mockData';
import { api, ApiError } from '@/lib/api';
import { UPLOAD_ERRORS, uploadErrorCode } from '@/lib/uploadErrors';
import { useSession } from '@/lib/session';
import PhoneQrPanel from '@/components/PhoneQrPanel';
import BatchResult, { demoBatch } from '@/components/student/BatchResult';
import { MathText } from '@/components/MathText';
import { acceptsFile, UPLOAD_MODE_FEATURE, UPLOAD_MODE_ORDER, UPLOAD_MODES, type UploadMode } from '@/lib/uploadModes';
import { hasFeature } from '@/lib/plans';
import { useStudentPlan } from '@/lib/useStudentPlan';
import { TierTag, UpgradePrompt } from '@/components/billing/PlanGate';
import type {
  ApiBatch,
  ApiPhoneUpload,
  BatchStatus,
  Stage2GradingAndAffectOutput,
  SubmissionIngestionPayload,
} from '@/types/birdBrains';

const MODE_ICON = { WORKSHEET_PHOTO: Camera, SLIDES_DECK: Presentation, TEXTBOOK_ASSIST: BookOpen } as const;

type Stage =
  | 'IDLE'
  | 'UPLOADING'
  | 'PRE_CHECKING'
  | 'INGESTING'
  | 'PROCESSING'
  | 'DONE'
  | 'DUPLICATE'
  | 'NEEDS_RETAKE'
  | 'ERROR'
  // Slides and textbook uploads (demo only until POST /submissions/batch exists).
  | 'BATCH_SENDING'
  | 'BATCH_DONE';

/** The subject to send when Quark should work it out from the page. */
const AUTO_SUBJECT = 'auto';

const PIPELINE: { stage: Stage; label: string; detail: string }[] = [
  { stage: 'UPLOADING', label: 'Uploading your photos', detail: 'Sending your pages and blurring any names or dates.' },
  { stage: 'PRE_CHECKING', label: 'Checking the photos are clear', detail: 'Confirming size and sharpness.' },
  { stage: 'INGESTING', label: 'Reading your handwriting', detail: 'Turning your handwriting into text, line by line.' },
  { stage: 'PROCESSING', label: 'Checking each line of your work', detail: 'Finding what went well and where it slipped.' },
];

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
  quality?: ImageQualityResult;
  error?: string;
  /** Digital slides, PDFs and screenshots skip the handwriting sharpness check. */
  skipCheck?: boolean;
}

interface ProblemState {
  /** Upload failure code, see lib/uploadErrors.ts. */
  code?: number;
  message: string;
  failedAt: number;
  status?: number;
}

const TIER_STYLE = {
  EXCELLENT: { label: 'Sharp', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', bar: 'bg-emerald-500' },
  ACCEPTABLE: { label: 'Readable', cls: 'bg-amber-50 text-amber-800 ring-amber-200', bar: 'bg-amber-500' },
  TOO_BLURRY: { label: 'Too Blurry · Code 101', cls: 'bg-rose-50 text-rose-700 ring-rose-200', bar: 'bg-rose-500' },
} as const;

/**
 * The upload page (/upload). `initialMode`, the mode the portal opened it with (see
 * `openCaptureMode`) or `?mode=` in the address picks what it takes: photos of
 * handwritten work (graded now), slides and PDF booklets, or textbook pages. Opening it
 * from a worksheet problem or a Classroom assignment always uses photos.
 */
export interface CaptureProps {
  initialMode?: UploadMode;
  /** Photos already picked or dropped on the dashboard: checked straight away. */
  initialFiles?: File[];
  /** Called with the finished diagnosis, which then opens in place of the "All done" screen. */
  onDone?: (grading: Stage2GradingAndAffectOutput) => void;
  /** Set when the form is a dashboard tab: called to leave it, with the slides or textbook upload just made. */
  onExit?: (batchId?: string) => void;
  /** Tells the dashboard whether an upload is being checked, or has stopped and needs a look. */
  onStatus?: (status: 'idle' | 'busy' | 'stopped') => void;
}

export default function CaptureModal({ initialMode, initialFiles, onDone, onExit, onStatus }: CaptureProps = {}) {
  const { closeCapture, captureContext, captureMode, captureSubject, role } = useRole();
  const [mode, setMode] = useState<UploadMode>('WORKSHEET_PHOTO');
  const [unitTopic, setUnitTopic] = useState('');
  const cfg = UPLOAD_MODES[mode];
  const photoMode = mode === 'WORKSHEET_PHOTO';
  const { live, profile, activeStudentId, getToken, bumpData } = useSession();
  const studentPlan = useStudentPlan();
  const modeLocked = !hasFeature(studentPlan, UPLOAD_MODE_FEATURE[mode]);
  // What this page is about. Quark works it out from a photo unless the student picks; practice worksheets are always math.
  const [pickedSubject, setPickedSubject] = useState<SubjectId | null>(captureSubject);
  /** Quark could not place the page, so the student has to say what it is. */
  const [mustPick, setMustPick] = useState(false);
  const [foundSubject, setFoundSubject] = useState<string | null>(null);
  const studentCourse = profile?.studentId === activeStudentId ? profile?.course : profile?.children?.find((c) => c.studentId === activeStudentId)?.course;
  const subjects = live && !captureContext?.worksheetGradingId ? uploadSubjects(studentCourse) : [];
  const ownSubject = parseCourse(studentCourse)?.subject.id ?? 'math';
  const canDetect = photoMode && subjects.length > 1;
  const subject = subjects.find((s) => s.id === pickedSubject)?.id ?? (canDetect ? (mustPick ? null : AUTO_SUBJECT) : ownSubject);
  const noteSubject = (sub: SubmissionIngestionPayload) => {
    if (sub.subjectDetected) setFoundSubject(parseCourse(sub.course)?.subject.name ?? null);
  };
  const [problem, setProblem] = useState<ProblemState | null>(null);
  const runId = useRef(0);
  // Demo uploads use the sample student; live uploads use the signed-in student (never shown).
  const studentId = demoPersonas.student.id;
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<Stage>('IDLE');
  const [payload, setPayload] = useState<SubmissionIngestionPayload | null>(null);
  const [grading, setGrading] = useState<Stage2GradingAndAffectOutput | null>(null);
  // Slides and textbook pages: where the batch is, and the finished result.
  const [batchStep, setBatchStep] = useState<'UPLOADING' | BatchStatus>('UPLOADING');
  const [batch, setBatch] = useState<ApiBatch | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Phones and tablets get a separate "Take photo" button that opens the rear camera directly
  // (works in the installed app on iPhone and Android, where there is no drag and drop).
  const cameraRef = useRef<HTMLInputElement>(null);
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Set while the result on screen comes from photos sent by a phone (the QR code).
  const phoneRun = useRef(false);
  const phonePoll = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // Photos that reached Quark but were not graded: "Try again" grades them without sending them twice.
  const sentId = useRef<string | null>(null);
  // This photo was sent before: its earlier upload can be opened from here.
  const [earlierId, setEarlierId] = useState<string | null>(null);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clearInterval(phonePoll.current);
    phoneRun.current = false;
    sentId.current = null;
    setEarlierId(null);
    runId.current++;
    setProblem(null);
    setFoundSubject(null);
    setFiles((prev) => {
      prev.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      return [];
    });
    setStage('IDLE');
    setPayload(null);
    setGrading(null);
    setBatch(null);
    setBatchStep('UPLOADING');
  }, []);

  const close = useCallback(() => {
    if (onExit) onExit(batch?.batchId);
    else closeCapture();
    reset();
  }, [closeCapture, onExit, batch, reset]);

  /** Graded: open the diagnosis, or show the "All done" screen where nothing else will. */
  const finish = (submission: SubmissionIngestionPayload, result: Stage2GradingAndAffectOutput) => {
    if (onDone) {
      onDone(result);
      reset();
    } else {
      setPayload(submission);
      setGrading(result);
      setStage('DONE');
    }
    if (live) bumpData();
  };

  const status =
    stage === 'IDLE' || stage === 'DONE' ? 'idle'
      : stage === 'DUPLICATE' || stage === 'NEEDS_RETAKE' || stage === 'ERROR' || stage === 'BATCH_DONE' ? 'stopped' : 'busy';
  useEffect(() => onStatus?.(status), [status, onStatus]);

  // Start on the mode the page was opened for (a ?mode= link works too).
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('mode');
    const linked = UPLOAD_MODE_ORDER.find((m) => m === fromUrl);
    setMode(captureContext ? 'WORKSHEET_PHOTO' : (initialMode ?? linked ?? captureMode));
    setUnitTopic('');
  }, [captureContext, captureMode, initialMode]);

  const switchMode = (next: UploadMode) => {
    if (next === mode) return;
    reset();
    setUnitTopic('');
    setMode(next);
  };

  // Leaving the page mid-upload stops following it (the server still finishes the work).
  useEffect(() => reset, [reset]);

  const addFiles = async (list: FileList | File[] | null) => {
    if (!list) return;
    sentId.current = null;
    const raw = Array.from(list); // copy now: the input is cleared right after this call starts
    // Photo modes: HEIC becomes JPEG and oversized camera shots are shrunk, before any check runs.
    const prepared = await Promise.all(
      raw.map((file) =>
        photoMode
          ? preparePhoto(file, cfg.maxFileBytes).then(
              (f) => ({ file: f, prepError: '' }),
              (err: Error) => ({ file, prepError: `Code 105 · ${err.message}` }),
            )
          : { file, prepError: '' },
      ),
    );
    const incoming = prepared.map(({ file, prepError }) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      prepError,
    }));
    setFiles((prev) => {
      const existingSignatures = new Set(prev.map((f) => `${f.file.name}:${f.file.size}:${f.file.lastModified}`));
      const annotated = incoming.map(({ prepError, ...q }, idx) => {
        if (prepError) return { ...q, error: prepError };
        const sig = `${q.file.name}:${q.file.size}:${q.file.lastModified}`;
        if (existingSignatures.has(sig)) {
          return { ...q, error: 'Code 108 · Duplicate photo: this file is already in your upload list.' };
        }
        existingSignatures.add(sig);
        if (q.file.size > cfg.maxFileBytes) {
          const mb = Math.round(cfg.maxFileBytes / (1024 * 1024));
          return { ...q, error: `Code 106 · File is over ${mb} MB. Please choose a smaller file.` };
        }
        if (!photoMode) {
          const used = [...prev, ...incoming.slice(0, idx)]
            .filter((f) => !('error' in f && f.error))
            .reduce((sum, f) => sum + f.file.size, 0);
          if (used + q.file.size > cfg.maxTotalBytes) {
            const mb = Math.round(cfg.maxTotalBytes / (1024 * 1024));
            return { ...q, error: `Code 106 · Over ${mb} MB in total. Send the rest in another upload.` };
          }
        }
        if (photoMode ? !q.file.type.startsWith('image/') : !acceptsFile(mode, q.file)) {
          return {
            ...q,
            error: photoMode
              ? 'Code 105 · Not an image file. Use a JPEG, PNG, or WebP photo.'
              : `Code 105 · This file type isn't supported here. ${cfg.subtitle}`,
          };
        }
        return cfg.runBlurCheck ? q : { ...q, skipCheck: true };
      });
      return [...prev, ...annotated].slice(0, cfg.maxFiles);
    });

    if (!cfg.runBlurCheck) return;
    incoming.forEach(async (q) => {
      if (q.prepError || !q.file.type.startsWith('image/') || q.file.size > cfg.maxFileBytes) return;
      try {
        const quality = await analyzeImage(q.file);
        setFiles((prev) =>
          prev.map((f) => (f.id === q.id && !f.error ? { ...f, quality } : f)),
        );
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) => (f.id === q.id ? { ...f, error: (err as Error).message } : f)),
        );
      }
    });
  };

  // Photos dropped or picked on the dashboard. Each set is taken once.
  const taken = useRef<File[] | undefined>(undefined);
  useEffect(() => {
    if (!initialFiles?.length || taken.current === initialFiles) return;
    taken.current = initialFiles;
    void addFiles(initialFiles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFiles]);

  const removeFile = (id: string) => {
    sentId.current = null;
    setFiles((prev) => {
      const gone = prev.find((f) => f.id === id);
      if (gone) URL.revokeObjectURL(gone.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const analyzing = files.some((f) => !f.quality && !f.error && !f.skipCheck);
  const allPassed =
    files.length > 0 &&
    files.length <= cfg.maxFiles &&
    files.every((f) => !f.error && (f.skipCheck || f.quality?.passed));
  const targetStudentId = live ? (activeStudentId ?? '') : studentId.trim();
  // Slides and textbook uploads need a topic, and an API, which the live site doesn't have yet.
  const modeAvailable = !live || cfg.liveReady;
  const canSubmit =
    allPassed &&
    !analyzing &&
    targetStudentId !== '' &&
    stage === 'IDLE' &&
    modeAvailable &&
    !modeLocked &&
    (!photoMode || subject !== null) &&
    (photoMode || unitTopic.trim() !== '');

  const failedCount = files.filter((f) => f.error || (f.quality && !f.quality.passed)).length;

  /** Drop the photos that failed the check and open the picker for a new one. */
  const retake = () => {
    files
      .filter((f) => f.error || (f.quality && !f.quality.passed))
      .forEach((f) => removeFile(f.id));
    setStage('IDLE');
    setProblem(null);
    (touch ? cameraRef : inputRef).current?.click();
  };

  const submit = (again = false) => {
    if (again ? !(allPassed && !analyzing && targetStudentId !== '') : !canSubmit) return;
    if (!photoMode) {
      void submitBatch();
      return;
    }
    const qualities = files.map((f) => f.quality!);
    const weakest = qualities.reduce((a, b) => (a.sharpnessScore <= b.sharpnessScore ? a : b));
    const smallest = qualities.reduce((a, b) =>
      Math.min(a.width, a.height) <= Math.min(b.width, b.height) ? a : b,
    );
    if (live) {
      void submitLive(weakest.sharpnessScore, again ? sentId.current : null);
      return;
    }
    const p: SubmissionIngestionPayload = {
      submissionId: `sub_${Date.now().toString().slice(-7)}`,
      studentId: targetStudentId,
      course: 'MPM2D',
      unitTopic: demoGrading.topic,
      imageResolution: { width: smallest.width, height: smallest.height },
      sharpnessScore: weakest.sharpnessScore,
      isQualityPassed: true,
      uploadedAt: new Date().toISOString(),
      fileUrls: files.map((f) => f.previewUrl),
      status: 'GRADED',
      gradingId: demoGrading.gradingId,
    };
    const steps: Stage[] = ['UPLOADING', 'PRE_CHECKING', 'INGESTING', 'PROCESSING', 'DONE'];
    steps.forEach((s, i) =>
      timers.current.push(
        setTimeout(() => {
          if (s === 'DONE') finish(p, demoGrading);
          else setStage(s);
        }, i * 950),
      ),
    );
  };

  /** Slides and textbook pages: POST /submissions/batch, then process it (a sample run in demo mode). */
  const submitBatch = async () => {
    const batchMode = mode as Exclude<UploadMode, 'WORKSHEET_PHOTO'>;
    setProblem(null);
    setBatch(null);
    setBatchStep('UPLOADING');
    setStage('BATCH_SENDING');
    if (!live) {
      timers.current.push(
        setTimeout(() => setBatchStep('READING'), 500),
        setTimeout(() => {
          setBatch(demoBatch(batchMode, unitTopic.trim(), files.length));
          setStage('BATCH_DONE');
        }, 1400),
      );
      return;
    }
    const run = ++runId.current;
    const alive = () => run === runId.current;
    let poll: ReturnType<typeof setInterval> | undefined;
    try {
      const token = await getToken();
      const form = new FormData();
      form.set('studentId', targetStudentId);
      form.set('uploadMode', batchMode);
      form.set('unitTopic', unitTopic.trim());
      if (subjects.length && subject) form.set('subject', subject);
      files.forEach((f) => form.append('files', f.file, f.file.name));
      const created = await api.createBatch(token, form);
      if (!alive()) return;
      setBatchStep('READING');
      poll = setInterval(() => {
        api
          .getBatch(token, created.batchId)
          .then((b) => {
            if (alive() && (b.status === 'READING' || b.status === 'GENERATING')) setBatchStep(b.status);
          })
          .catch(() => {});
      }, 2000);
      const done = await api.processBatch(token, created.batchId);
      if (!alive()) return;
      setBatch(done);
      setStage('BATCH_DONE');
      bumpData();
    } catch (err) {
      if (!alive()) return;
      setProblem({
        code: err instanceof ApiError ? uploadErrorCode(err.status, err.detail, err.code) : 900,
        message:
          err instanceof ApiError && err.detail === 'FREE_LIMIT_REACHED'
            ? 'You have used all your Free AI checks for this month. They reset on the 1st. You can still save this in a binder without a check.'
            : err instanceof Error
              ? err.message
              : 'Something went wrong. Please try again.',
        failedAt: 0,
        status: err instanceof ApiError ? err.status : undefined,
      });
      setStage('BATCH_DONE');
    } finally {
      clearInterval(poll);
    }
  };

  /** Run a batch that failed on our side (5xx) again: same files, no extra upload. */
  const retryBatch = async () => {
    if (!batch) return;
    const id = batch.batchId;
    const run = ++runId.current;
    setProblem(null);
    setBatchStep('READING');
    setStage('BATCH_SENDING');
    try {
      const done = await api.processBatch(await getToken(), id);
      if (run !== runId.current) return;
      setBatch(done);
      setStage('BATCH_DONE');
      bumpData();
    } catch (err) {
      if (run !== runId.current) return;
      setProblem({
        code: err instanceof ApiError ? uploadErrorCode(err.status, err.detail, err.code) : 900,
        message: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        failedAt: 0,
        status: err instanceof ApiError ? err.status : undefined,
      });
      setStage('BATCH_DONE');
    }
  };

  /** Send the photos and follow the grading. With `sent`, those photos already arrived: only grade them. */
  const submitLive = async (sharpnessScore: number, sent: string | null = null) => {
    const run = ++runId.current;
    const alive = () => run === runId.current;
    let reached = 0;
    setFoundSubject(null);
    const go = (s: Stage) => {
      if (!alive()) return;
      const idx = PIPELINE.findIndex((p) => p.stage === s);
      if (idx >= 0) reached = Math.max(reached, idx);
      setStage(s);
    };
    let poll: ReturnType<typeof setInterval> | undefined;
    try {
      const token = await getToken();
      go(sent ? 'PRE_CHECKING' : 'UPLOADING');
      const form = new FormData();
      form.set('studentId', targetStudentId);
      form.set('sharpnessScore', String(sharpnessScore));
      if (subjects.length && subject) form.set('subject', subject);
      if (captureContext?.worksheetGradingId) {
        form.set('worksheetGradingId', captureContext.worksheetGradingId);
        form.set('worksheetProblem', captureContext.problem.slice(0, 500));
      }
      if (captureContext?.classroomCourseId && captureContext.classroomWorkId) {
        form.set('classroomCourseId', captureContext.classroomCourseId);
        form.set('classroomWorkId', captureContext.classroomWorkId);
      }
      files.forEach((f) => form.append('files', f.file));

      const submissionId = sent ?? (await api.createSubmission(token, form)).submissionId;
      if (!alive()) return;
      sentId.current = submissionId;
      go('PRE_CHECKING');

      poll = setInterval(() => {
        api
          .getSubmission(token, submissionId)
          .then((sub) => {
            if (alive()) noteSubject(sub);
            if (sub.status === 'TRANSCRIBING') go('INGESTING');
            else if (sub.status === 'GRADING') go('PROCESSING');
          })
          .catch(() => {});
      }, 1500);

      const result = await api.processSubmission(token, submissionId);
      if (!alive()) return;
      if (result.submission.status === 'NEEDS_RETAKE') {
        const code = result.submission.failureCode && UPLOAD_ERRORS[result.submission.failureCode] ? result.submission.failureCode : 201;
        setProblem({
          code,
          message: UPLOAD_ERRORS[code].message,
          failedAt: 2,
          status: 422,
        });
        setStage('NEEDS_RETAKE');
        return;
      }
      if (result.grading) finish(result.submission, result.grading);
    } catch (err) {
      if (!alive()) return;
      if (err instanceof ApiError && err.status === 409) {
        setEarlierId(err.submissionId ?? null);
        setProblem({
          code: uploadErrorCode(409, err.detail, err.code ?? 108),
          message:
            err.detail || 'This photo was already uploaded earlier. Open your student dashboard to see that diagnostic.',
          failedAt: 0,
          status: 409,
        });
        setStage('DUPLICATE');
        return;
      }
      if (err instanceof ApiError && err.status === 422) {
        setProblem({
          code: uploadErrorCode(422, err.detail, err.code),
          message:
            err.detail || 'The photo is too blurry or below 1080p. Please retake it in good light and try again.',
          failedAt: 1,
          status: 422,
        });
        setStage('NEEDS_RETAKE');
        return;
      }
      const message =
        err instanceof ApiError && err.detail === 'FREE_LIMIT_REACHED'
          ? 'You have used all your Free AI checks for this month. They reset on the 1st. You can still save this in a binder without a check.'
          : err instanceof Error
            ? err.message
            : 'Something went wrong. Please try again.';
      setProblem({
        code: err instanceof ApiError ? uploadErrorCode(err.status, err.detail, err.code) : 900,
        message,
        failedAt: reached,
        status: err instanceof ApiError ? err.status : undefined,
      });
      setStage('ERROR');
    } finally {
      clearInterval(poll);
    }
  };

  /** Follow photos sent from a phone through the same progress steps as a computer upload. */
  const onPhoneUpdate = async (s: ApiPhoneUpload) => {
    if (s.state === 'PROCESSING' && s.submissionId) {
      const run = ++runId.current;
      phoneRun.current = true;
      setProblem(null);
      setFoundSubject(null);
      setStage('PRE_CHECKING');
      clearInterval(phonePoll.current);
      const id = s.submissionId;
      phonePoll.current = setInterval(async () => {
        try {
          const sub = await api.getSubmission(await getToken(), id);
          if (run !== runId.current) return;
          noteSubject(sub);
          if (sub.status === 'TRANSCRIBING') setStage('INGESTING');
          else if (sub.status === 'GRADING') setStage('PROCESSING');
        } catch {
          /* keep showing the last step */
        }
      }, 1500);
      return;
    }
    // A quick read can finish between two checks, so a finished link also starts a phone run.
    if (!s.submissionId) return;
    if (!phoneRun.current) {
      ++runId.current;
      phoneRun.current = true;
    }
    clearInterval(phonePoll.current);
    const run = runId.current;
    if (s.state === 'DONE') {
      try {
        // Already graded by the phone's request; this returns that result.
        const result = await api.processSubmission(await getToken(), s.submissionId);
        if (run !== runId.current) return;
        if (result.grading) finish(result.submission, result.grading);
      } catch (err) {
        if (run !== runId.current) return;
        setProblem({ code: 900, message: err instanceof Error ? err.message : 'Could not load the result.', failedAt: 3 });
        setStage('ERROR');
      }
    } else if (s.state === 'NEEDS_RETAKE') {
      const code = s.failureCode && UPLOAD_ERRORS[s.failureCode] ? s.failureCode : 201;
      setProblem({ code, message: UPLOAD_ERRORS[code].message, failedAt: 2, status: 422 });
      setStage('NEEDS_RETAKE');
    } else if (s.state === 'FAILED') {
      const code = s.failureCode && UPLOAD_ERRORS[s.failureCode] ? s.failureCode : 900;
      setProblem({ code, message: UPLOAD_ERRORS[code]?.message ?? 'Something went wrong. Please try again.', failedAt: 3 });
      setStage('ERROR');
    }
  };

  const showPhone = live && !touch && targetStudentId !== '' && photoMode;
  const ModeIcon = MODE_ICON[mode];

  const activeIndex =
    stage === 'ERROR' || stage === 'DUPLICATE' || stage === 'NEEDS_RETAKE'
      ? (problem?.failedAt ?? 0)
      : PIPELINE.findIndex((p) => p.stage === stage);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      {!onExit && (
        <button type="button" onClick={close} className="btn btn-sm btn-secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {role === 'parent' ? 'Parent dashboard' : 'Your dashboard'}
        </button>
      )}
      <section
        aria-labelledby="capture-title"
        className="flex w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <h1 id="capture-title" className="flex items-center gap-2 !text-2xl font-bold text-slate-900">
              {!captureContext && <ModeIcon className="h-5 w-5 text-indigo-600" aria-hidden />}
              {captureContext ? 'Upload your work' : cfg.title}
            </h1>
            {files.length === 0 && <TierTag feature={UPLOAD_MODE_FEATURE[mode]} locked={modeLocked} className="my-2" />}
            {captureContext ? (
              <p className="text-sm text-slate-600">
                For{' '}
                {captureContext.classroomWorkId ? (
                  `${captureContext.problem} (Google Classroom)`
                ) : (
                  <MathText text={captureContext.problem} />
                )}
              </p>
            ) : files.length > 0 ? null : (
              <p className="text-sm text-slate-500">
                {photoMode
                  ? 'We check each photo is big and sharp enough to read before it is sent.'
                  : cfg.blurb}
              </p>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-5 px-4 py-5 sm:px-6">
          {stage === 'IDLE' && !captureContext && files.length === 0 && (
            <div role="tablist" aria-label="What are you uploading?" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-medium sm:text-sm">
              {UPLOAD_MODE_ORDER.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`rounded-lg px-2 py-2 transition ${
                    mode === m ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {UPLOAD_MODES[m].tab}
                    {!hasFeature(studentPlan, UPLOAD_MODE_FEATURE[m]) && (
                      <TierTag feature={UPLOAD_MODE_FEATURE[m]} locked className="hidden sm:inline-flex" />
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
          {stage === 'IDLE' && !modeAvailable && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
              {cfg.title} is coming soon. You can already try it on the How it works page and in demo mode.
            </p>
          )}
          {stage === 'BATCH_SENDING' || stage === 'BATCH_DONE' ? (
            <BatchView
              mode={mode}
              done={stage === 'BATCH_DONE'}
              step={batchStep}
              batch={batch}
              problem={problem}
              demo={!live}
              onAnother={() => {
                reset();
                setUnitTopic('');
              }}
              onBack={() => {
                setProblem(null);
                setBatch(null);
                setStage('IDLE');
              }}
              onRetry={live && batch?.status === 'FAILED' && (batch.failureCode ?? 900) >= 500 ? () => void retryBatch() : undefined}
              onClose={close}
            />
          ) : stage === 'IDLE' && modeLocked ? (
            <UpgradePrompt feature={UPLOAD_MODE_FEATURE[mode]} />
          ) : stage === 'IDLE' ? (
            <>
              {!photoMode && (
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-slate-700">Unit or topic</span>
                  <input
                    value={unitTopic}
                    maxLength={200}
                    onChange={(e) => setUnitTopic(e.target.value)}
                    placeholder={cfg.topicPlaceholder}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </label>
              )}
              {files.length > 0 && (
                <ul className="space-y-2">
                  {files.map((f) => (
                    <FileRow key={f.id} item={f} onRemove={() => removeFile(f.id)} />
                  ))}
                </ul>
              )}

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  addFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center transition sm:px-6 ${files.length ? 'py-3' : 'py-7 sm:py-8'} ${
                  dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
                }`}
              >
                {files.length === 0 && <UploadCloud className="mb-2 h-9 w-9 text-indigo-500" aria-hidden />}
                <p className="text-sm font-semibold text-slate-800">
                  {files.length ? (photoMode ? 'Add another page' : 'Add another file') : photoMode ? 'Drag photos here, or tap to choose' : 'Drag files here, or tap to choose'}
                </p>
                <p className={files.length ? 'hidden' : 'text-xs text-slate-500'}>
                  {photoMode
                    ? `JPEG, PNG or WebP · at least 1080p (shorter side ≥ ${MIN_SHORT_EDGE}px) · up to ${cfg.maxFiles} pages (12 MB each).`
                    : cfg.subtitle}
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept={cfg.accept}
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              {touch && photoMode && (
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="w-full btn btn-lg btn-primary"
                >
                  <Camera className="h-5 w-5" aria-hidden /> Take photo
                </button>
              )}
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden />
                <span>
                  {photoMode
                    ? 'Before a photo is saved, Quark blurs names, dates, class and student-number fields and removes location data.'
                    : 'Slides and textbook pages are used to make practice, not graded as your work. Leave out pages with other students’ names on them.'}
                </span>
              </p>

              {photoMode && failedCount > 0 && !analyzing && (
                <RetakeTipsCard
                  title={
                    failedCount === 1
                      ? 'One photo is too blurry, too small, or cannot be used'
                      : `${failedCount} photos are too blurry, too small, or cannot be used`
                  }
                  onRetake={retake}
                />
              )}
            </>
          ) : (
            <PipelineView
              stage={stage}
              activeIndex={activeIndex}
              payload={payload}
              grading={grading}
              problem={problem}
              found={foundSubject}
              guessed={subject === AUTO_SUBJECT}
              onRetry={() => {
                setProblem(null);
                if (phoneRun.current) {
                  reset();
                  return;
                }
                submit(true);
              }}
              onRetake={() => {
                setProblem(null);
                if (phoneRun.current) {
                  reset(); // the phone code stays open for another photo
                  return;
                }
                reset();
                setTimeout(() => (touch ? cameraRef : inputRef).current?.click(), 50);
              }}
              onBack={() => {
                if (problem?.code === 203 && subject === AUTO_SUBJECT) setMustPick(true);
                setProblem(null);
                if (phoneRun.current) {
                  reset(); // photos from a phone are not on this computer: start over
                  return;
                }
                setStage('IDLE');
              }}
              onOpenEarlier={earlierId ? () => void submitLive(0, earlierId) : undefined}
              resultsHref={`/${role}`}
              onLeave={reset}
            />
          )}
          {stage === 'IDLE' && subjects.length > 1 && !modeLocked && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-slate-700">Subject of this page</legend>
              <div className="flex flex-wrap gap-2">
                {[...(canDetect && !mustPick ? [{ id: AUTO_SUBJECT, name: 'Work it out for me' } as const] : []), ...subjects].map((s) => (
                  <label
                    key={s.id}
                    className={`inline-flex min-h-[2.5rem] cursor-pointer items-center rounded-lg border px-3 text-sm font-semibold transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600 ${
                      subject === s.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900'
                    }`}
                  >
                    <input type="radio" name="upload-subject" value={s.id} checked={subject === s.id} onChange={() => setPickedSubject(s.id === AUTO_SUBJECT ? null : s.id)} className="sr-only" />
                    {s.name}
                  </label>
                ))}
              </div>
              {canDetect && (
                <p className="mt-2 text-sm text-slate-600">
                  {subject === AUTO_SUBJECT
                    ? 'Quark reads the page and picks the binder. You can change it afterwards.'
                    : subject
                      ? `This page goes in your ${subjects.find((s) => s.id === subject)?.name} binder.`
                      : 'Pick the subject of this page to go on.'}
                </p>
              )}
            </fieldset>
          )}
          {/* Kept mounted through the progress steps so it keeps watching for the phone's photos. */}
          {showPhone && subject && (
            <div className={stage === 'IDLE' && files.length === 0 ? 'rounded-2xl bg-indigo-50/60 p-3 ring-1 ring-indigo-100' : 'hidden'}>
              <PhoneQrPanel
                compact
                request={{
                  kind: 'new',
                  studentId: targetStudentId,
                  ...(subjects.length ? { subject } : {}),
                  ...(captureContext?.worksheetGradingId
                    ? { worksheetGradingId: captureContext.worksheetGradingId, problem: captureContext.problem.slice(0, 500) }
                    : {}),
                  ...(captureContext?.classroomCourseId && captureContext.classroomWorkId
                    ? {
                        classroomCourseId: captureContext.classroomCourseId,
                        classroomWorkId: captureContext.classroomWorkId,
                        problem: captureContext.problem.slice(0, 500),
                      }
                    : {}),
                }}
                onUpdate={(s) => void onPhoneUpdate(s)}
              />
            </div>
          )}
        </div>

        {stage === 'IDLE' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:px-6">
            <p className="text-xs text-slate-500">
              {live && !targetStudentId
                ? profile
                  ? 'Link a student on the parent dashboard before uploading.'
                  : 'Log in with the Dashboard button before uploading.'
                : !modeAvailable
                  ? 'Coming soon on your account.'
                  : modeLocked
                    ? 'Upgrade to use this upload type.'
                  : files.length === 0
                    ? photoMode
                      ? 'Add at least one photo.'
                      : 'Add at least one file.'
                    : analyzing
                      ? 'Checking image quality…'
                      : !allPassed
                        ? photoMode
                          ? 'Retake or remove the photos that did not pass the check.'
                          : 'Remove the files that can’t be used.'
                        : !subject
                          ? 'Pick the subject of this page.'
                        : !photoMode && !unitTopic.trim()
                          ? 'Add the unit or topic.'
                          : `${files.length} ${photoMode ? 'photo' : 'file'}${files.length > 1 ? 's' : ''} ready.`}
            </p>
            <button
              onClick={() => submit()}
              disabled={!canSubmit}
              className="btn btn-primary"
            >
              {photoMode ? <ImagePlus className="h-4 w-4" aria-hidden /> : <UploadCloud className="h-4 w-4" aria-hidden />}
              {cfg.ctaLabel}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function RetakeTipsCard({
  title,
  message,
  onRetake,
}: {
  title: string;
  message?: string;
  onRetake: () => void;
}) {
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
      <div className="min-w-0 space-y-2 text-sm text-amber-900">
        <p className="font-semibold">{title}</p>
        {message && <p className="text-amber-800">{message}</p>}
        <ul className="list-disc space-y-1 pl-4 text-xs text-amber-800">
          <li>Place the page on a flat table in bright light with no shadows across your writing.</li>
          <li>Hold the phone steady directly above the page so the lines aren&apos;t angled.</li>
          <li>Fill the frame with your work so every word, number and sign looks crisp.</li>
        </ul>
        <button
          type="button"
          onClick={onRetake}
          className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          <Camera className="h-4 w-4" aria-hidden /> Retake photo
        </button>
      </div>
    </div>
  );
}

function FileRow({ item, onRemove }: { item: QueuedFile; onRemove: () => void }) {
  const q = item.quality;
  const tier = q ? TIER_STYLE[q.tier] : null;
  const passed = !item.error && (Boolean(item.skipCheck) || Boolean(q?.passed));
  return (
    <li className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5">
      {item.file.type.startsWith('image/') ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.previewUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover" />
      ) : (
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
          <FileText className="h-6 w-6" aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{item.file.name}</p>
        {item.error ? (
          <p className="text-xs text-rose-600">{item.error}</p>
        ) : item.skipCheck ? (
          <p className="text-xs text-slate-500">
            {(item.file.size / (1024 * 1024)).toFixed(1)} MB · ready
          </p>
        ) : !q ? (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Loader2 className="h-3 w-3 animate-spin" /> Checking resolution and sharpness…
          </p>
        ) : (
          <div className="mt-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className={`rounded-full px-2 py-0.5 font-medium ring-1 ${
                  q.resolutionOk
                    ? 'bg-slate-100 text-slate-700 ring-slate-200'
                    : 'bg-rose-50 text-rose-700 ring-rose-200'
                }`}
              >
                {q.width}×{q.height}
                {!q.resolutionOk && ' · below 1080p'}
              </span>
              <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${tier!.cls}`}>{tier!.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${tier!.bar}`} style={{ width: `${q.sharpnessScore}%` }} />
              </div>
              <span className="w-24 text-right text-xs tabular-nums text-slate-500">
                sharpness {q.sharpnessScore}/100
              </span>
            </div>
          </div>
        )}
      </div>
      {(q || item.error || item.skipCheck) &&
        (passed ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-label="Passed" />
        ) : (
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" aria-label="Failed" />
        ))}
      <button
        onClick={onRemove}
        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
        aria-label={`Remove ${item.file.name}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

const BATCH_STEPS: { step: 'UPLOADING' | BatchStatus; label: string }[] = [
  { step: 'UPLOADING', label: 'Uploading your files' },
  { step: 'READING', label: 'Reading the slides and pages' },
  { step: 'GENERATING', label: 'Writing your practice' },
];

/** Slides and textbook uploads: progress, then the practice set or hints (or what went wrong). */
function BatchView({
  mode,
  done,
  step,
  batch,
  problem,
  demo,
  onAnother,
  onBack,
  onRetry,
  onClose,
}: {
  mode: UploadMode;
  done: boolean;
  step: 'UPLOADING' | BatchStatus;
  batch: ApiBatch | null;
  problem: ProblemState | null;
  demo: boolean;
  onAnother: () => void;
  onBack: () => void;
  /** Set when the batch failed on our side and can be run again. */
  onRetry?: () => void;
  onClose: () => void;
}) {
  const slides = mode === 'SLIDES_DECK';
  if (!done) {
    const at = Math.max(0, BATCH_STEPS.findIndex((s) => s.step === step));
    return (
      <div className="space-y-5 py-4" aria-live="polite">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900">
            {slides ? 'Making practice from your slides…' : 'Reading your textbook pages…'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">This can take up to a minute. Keep this window open.</p>
        </div>
        <ol className="space-y-3">
          {BATCH_STEPS.map((s, i) => (
            <li key={s.step} className="flex items-center gap-3">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  i < at ? 'bg-emerald-500 text-white' : i === at ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {i < at ? <CheckCircle2 className="h-4 w-4" /> : i === at ? <Loader2 className="h-4 w-4 animate-spin" /> : i + 1}
              </span>
              <span className={`text-sm ${i <= at ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{s.label}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const failedCode = problem?.code ?? (batch?.status === 'FAILED' ? (batch.failureCode ?? 900) : undefined);
  if (failedCode !== undefined) {
    const info = UPLOAD_ERRORS[failedCode];
    return (
      <div className="space-y-4 py-2">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">{info?.title ?? 'That didn’t work'}</h3>
          <p className="mt-1 text-sm text-slate-600">{problem?.message ?? info?.message ?? 'Something went wrong. Please try again.'}</p>
          <ErrorCodeLine code={failedCode} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onBack} className="btn btn-secondary">
            Back to files
          </button>
          {onRetry ? (
            <button type="button" onClick={onRetry} className="btn btn-primary">
              <RotateCcw className="h-4 w-4" aria-hidden /> Try again
            </button>
          ) : (
            <button type="button" onClick={onClose} className="btn btn-primary">
              Close
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 py-2" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">
            {slides ? 'Your practice set is ready' : 'Hints for your textbook problems'}
          </h3>
          <p className="text-sm text-slate-600">
            {batch?.unitTopic}
            {batch ? ` · ${batch.files.length} file${batch.files.length === 1 ? '' : 's'}` : ''}
            {demo ? ' · sample run, nothing was sent' : ' · saved in your upload history'}
          </p>
        </div>
      </div>
      {batch && <BatchResult batch={batch} />}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onAnother} className="btn btn-secondary">
          Upload more
        </button>
        <button type="button" onClick={onClose} className="btn btn-primary">
          Done
        </button>
      </div>
    </div>
  );
}

/** "Code 201 · Handwriting unclear" and what to do next, for any failed upload. */
function ErrorCodeLine({ code }: { code?: number }) {
  const info = code ? UPLOAD_ERRORS[code] : undefined;
  if (!code || !info) return null;
  return (
    <div className="mt-2 text-xs text-slate-600">
      <p>
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">Code {code}</span>{' '}
        {info.title}
      </p>
      <p className="mt-1">{info.action}</p>
      {info.ours && <p className="mt-1 text-slate-500">This one is on our side, not yours. If it keeps happening, tell us the code.</p>}
    </div>
  );
}

function PipelineView({
  stage,
  activeIndex,
  payload,
  grading,
  problem,
  found,
  guessed,
  onRetry,
  onRetake,
  onBack,
  onOpenEarlier,
  resultsHref,
  onLeave,
}: {
  stage: Stage;
  activeIndex: number;
  payload: SubmissionIngestionPayload | null;
  grading: Stage2GradingAndAffectOutput | null;
  problem: ProblemState | null;
  /** The subject Quark worked out from the page. */
  found: string | null;
  /** The student left the subject to Quark. */
  guessed: boolean;
  onRetry: () => void;
  onRetake: () => void;
  onBack: () => void;
  /** Opens the diagnosis this photo already has. Missing when the API did not say which upload it was. */
  onOpenEarlier?: () => void;
  /** The dashboard the results links open (student or parent). */
  resultsHref: string;
  /** Clears the upload as a results link navigates away. */
  onLeave: () => void;
}) {
  const done = stage === 'DONE';
  const duplicate = stage === 'DUPLICATE';
  const needsRetake = stage === 'NEEDS_RETAKE';
  const errored = stage === 'ERROR';

  if (duplicate) {
    return (
      <div className="space-y-5 py-2">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-600">
            <CopyCheck className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">Same photo already uploaded</h3>
          <p className="mt-1 text-sm text-slate-600">
            {problem?.message ?? 'This photo was already uploaded earlier. Open your earlier diagnostic instead.'}
          </p>
          <ErrorCodeLine code={problem?.code} />
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Camera className="h-4 w-4" aria-hidden /> Choose a different photo
          </button>
          {onOpenEarlier ? (
            <button type="button" onClick={onOpenEarlier} className="btn btn-primary">Open earlier diagnostic</button>
          ) : (
            <Link href={resultsHref} onClick={onLeave} className="btn btn-primary">Open earlier diagnostic</Link>
          )}
        </div>
      </div>
    );
  }

  // The photo is fine, the subject is not: go back with the photos kept.
  if (needsRetake && problem?.code === 203) {
    return (
      <div className="space-y-5 py-2 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-600">
          <BookOpen className="h-7 w-7" aria-hidden />
        </span>
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{guessed ? 'Which subject is this?' : 'Is this the right subject?'}</h3>
          <p className="mt-1 text-sm text-slate-600">{guessed ? 'Quark couldn’t tell what subject this page is.' : UPLOAD_ERRORS[203].message}</p>
          <ErrorCodeLine code={203} />
        </div>
        <button type="button" onClick={onBack} className="btn btn-primary">{guessed ? 'Pick the subject' : 'Change the subject'}</button>
      </div>
    );
  }

  // The photo was clear, but there was no work to check on it: tips for a sharper photo would be wrong advice.
  if (needsRetake && (problem?.code === 202 || problem?.code === 208)) {
    const info = UPLOAD_ERRORS[problem.code];
    return (
      <div className="mx-auto max-w-lg space-y-5 py-2 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-600">
          <FileText className="h-7 w-7" aria-hidden />
        </span>
        <div role="alert">
          <h3 className="text-lg font-semibold text-slate-900">{info.title}</h3>
          <p className="mt-2 text-slate-700">{info.message}</p>
          <p className="mt-2 text-slate-700">{info.action}</p>
          <p className="mt-2 text-sm text-slate-500">Code {problem.code}</p>
        </div>
        <button type="button" onClick={onRetake} className="btn btn-primary">
          <Camera className="h-4 w-4" aria-hidden /> Choose another photo
        </button>
      </div>
    );
  }

  if (needsRetake) {
    return (
      <div className="space-y-5 py-2">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-600">
            <Camera className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">Please retake a clearer photo</h3>
          <p className="mt-1 text-sm text-slate-600">
            {(problem?.code && UPLOAD_ERRORS[problem.code]?.message) ||
              'We couldn’t read the handwriting clearly enough to grade each line fairly.'}
          </p>
          <ErrorCodeLine code={problem?.code} />
        </div>

        <RetakeTipsCard
          title="How to get a clear photo"
          message={problem?.message}
          onRetake={onRetake}
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary"
          >
            Back to photos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-2">
      {done ? (
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">All done!</h3>
        </div>
      ) : errored ? (
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            {problem?.status === 503
              ? 'Privacy check couldn’t finish'
              : problem?.status === 402
                ? 'No Free AI checks left this month'
                : 'That didn’t work'}
          </h3>
        </div>
      ) : (
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900">Diagnosing your work…</h3>
          <p className="mt-1 text-sm text-slate-500">This can take a little while. Keep this window open.</p>
        </div>
      )}

      <ol className="space-y-3" aria-live="polite">
        {PIPELINE.map((p, i) => {
          const complete = done || i < activeIndex;
          const failed = errored && i === activeIndex;
          const active = !done && !failed && i === activeIndex;
          return (
            <li key={p.stage} className="flex items-start gap-3">
              <span
                className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  complete
                    ? 'bg-emerald-500 text-white'
                    : failed
                      ? 'bg-rose-500 text-white'
                      : active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                }`}
              >
                {complete ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : failed ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : active ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  i + 1
                )}
              </span>
              <div className="min-w-0">
                <p
                  className={`text-sm ${
                    complete || active || failed ? 'font-semibold text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {p.label}
                </p>
                {(active || failed) && <p className="text-xs text-slate-500">{p.stage === 'INGESTING' && found ? `This looks like ${found}. ` : ''}{p.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {errored && (
        <div className="space-y-4">
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {problem?.message ?? 'Something went wrong. Please try again.'}
            <ErrorCodeLine code={problem?.code} />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to photos
            </button>
            {problem?.status !== 402 && (
              <button
                type="button"
                onClick={onRetry}
                className="btn btn-primary"
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Try again
              </button>
            )}
          </div>
        </div>
      )}

      {done && payload && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Your work has been checked. See what went well and where you got stuck on the student dashboard.
          </div>

          {grading?.pillarQuirks?.length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Quirks and antiquirks</p>
              <PillarQuirkChips pillars={grading.pillarQuirks} className="mt-2" subject={grading.subject} />
            </div>
          ) : null}

          {grading && grading.entityExtractions.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Mistakes spotted
              </p>
              <ul className="mt-2 space-y-2">
                {uniqueMistakes(grading.entityExtractions).map((m, idx) => {
                  const prefix = codePillar(m.misconceptionId);
                  const pillar = prefix ? pillarFor(prefix, grading.subject) : undefined;
                  return (
                    <li key={`${m.misconceptionId}-${idx}`} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pillar?.color ?? '#64748b' }} aria-hidden />
                      <span className="font-semibold text-slate-800">{mistakeName(m.misconceptionId)}</span>
                      {m.count > 1 && <span className="text-slate-500">×{m.count}</span>}
                      {pillar && <span className="text-slate-500">· {pillar.short}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <summary className="cursor-pointer font-medium text-slate-600">
              Submission details <span className="font-mono">{payload.submissionId}</span>
            </summary>
            <pre className="mt-2 overflow-x-auto text-slate-700">{JSON.stringify(payload, null, 2)}</pre>
          </details>
          <div className="flex justify-end">
            <Link
              href={resultsHref}
              onClick={onLeave}
              className="btn btn-primary"
            >
              See the results
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
