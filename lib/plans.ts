/**
 * The three plans and what each one unlocks. Mirrors backend/birdbrains/plans.py:
 * the API enforces it (402 PREMIUM_ONLY / MAX_ONLY), this file decides what the site
 * shows or locks. Each plan includes everything in the plans below it.
 */
import type { PlanTier } from '@/types/birdBrains';

export const PLANS: PlanTier[] = ['free', 'premium', 'max'];
export const PAID_PLANS: Exclude<PlanTier, 'free'>[] = ['premium', 'max'];

export const PLAN_NAMES: Record<PlanTier, string> = { free: 'Free', premium: 'Premium', max: 'Max' };

/** Shown when Stripe has no price to report. Matches tools/stripe_setup.py defaults (CAD). */
export const LIST_PRICES: Record<PlanTier, number> = { free: 0, premium: 15, max: 29 };

export const PLAN_TAGLINES: Record<PlanTier, string> = {
  free: 'Unlimited saving, 10 AI checks a month',
  premium: 'Unlimited AI checks',
  max: 'Unlimited checks, textbook help and classes',
};

export type Feature =
  // Free
  | 'photo_upload'
  | 'stage1_transcription'
  | 'error_diagnosis'
  | 'error_trace'
  | 'carry_forward'
  | 'binders'
  | 'upload_cap'
  | 'upload_history'
  | 'privacy_scrub'
  | 'parent_dashboard'
  | 'worksheets'
  | 'nightly_worksheets'
  | 'worksheet_pdf'
  | 'mastery_charts'
  // Premium
  | 'unlimited_uploads'
  | 'mastery_forecast'
  | 'deep_diagnosis'
  | 'affect_telemetry'
  | 'deescalation_mode'
  | 'speed_bump_mode'
  | 'progressive_fade_mode'
  | 'scaffolding_widgets'
  | 'parent_friction_alerts'
  | 'slides_upload'
  | 'bulk_upload'
  | 'chrome_extension'
  | 'lms_integration'
  // Max
  | 'textbook_assist'
  | 'google_classroom'
  | 'teacher_reports';

export type FeatureCategory =
  | 'Uploads & Ingestion'
  | 'AI Diagnostics'
  | 'Worksheets & Practice'
  | 'Parent & School'
  | 'Affect & Scaffolding';

export interface FeatureInfo {
  id: Feature;
  plan: PlanTier;
  name: string;
  category: FeatureCategory;
  description: string;
  /** On the plan but not available yet (keep in step with app/schools/page.tsx). */
  comingSoon?: boolean;
}

/** In the order the Plans page lists them. */
export const FEATURES: FeatureInfo[] = [
  // ---------------------------------------------------------------- Free
  { id: 'binders', plan: 'free', category: 'Uploads & Ingestion', name: 'A binder for every subject, with unlimited saving',
    description: 'Keep notes, worksheets and old tests as photos, PDF, Word or PowerPoint files. Choose how long each is kept, and download copies any time. Saving never uses an AI check.' },
  { id: 'photo_upload', plan: 'free', category: 'Uploads & Ingestion', name: 'Handwritten worksheet photo upload',
    description: 'Snap or upload 1–6 photos of handwritten work in any subject, with an automatic blur and resolution check.' },
  { id: 'stage1_transcription', plan: 'free', category: 'AI Diagnostics', name: 'Handwriting to math transcription',
    description: 'Every handwritten step is read and written out as clean math.' },
  { id: 'error_diagnosis', plan: 'free', category: 'AI Diagnostics', name: 'Error diagnosis with official codes',
    description: 'Mistakes are sorted into six pillars (Concepts, Strategy, Procedure, Calculation, Communication and Test habits), each with a named code.' },
  { id: 'error_trace', plan: 'free', category: 'AI Diagnostics', name: 'Step-by-step error trace',
    description: 'Shows the exact line where things went wrong, in plain, blame-free language.' },
  { id: 'carry_forward', plan: 'free', category: 'AI Diagnostics', name: 'Carry-forward protection',
    description: 'No double penalty when later steps are right given an earlier slip.' },
  { id: 'upload_cap', plan: 'free', category: 'Uploads & Ingestion', name: 'Monthly AI checks',
    description: '10 AI homework checks a month, with a count of how many are left. Only checks count; saving doesn’t.' },
  { id: 'upload_history', plan: 'free', category: 'Worksheets & Practice', name: 'Patterns across your pages',
    description: 'Each binder counts the mistakes that keep coming up and links to the pages they are on.' },
  { id: 'privacy_scrub', plan: 'free', category: 'Uploads & Ingestion', name: 'Name blurring on photos',
    description: 'Names, emails and phone numbers are blurred before a photo is saved or read. You can turn it off for photos you only save. Work stays in Canada for as long as you choose.' },
  { id: 'parent_dashboard', plan: 'free', category: 'Parent & School', name: 'Parent dashboard and linked accounts',
    description: 'Link a student with a code to follow their progress and error breakdown.' },
  { id: 'worksheets', plan: 'free', category: 'Worksheets & Practice', name: 'Interactive 3-stage practice worksheets',
    description: 'Practice online: see the mistake, fill in guided steps, then solve one on your own.' },
  { id: 'nightly_worksheets', plan: 'free', category: 'Worksheets & Practice', name: 'Nightly worksheets',
    description: 'A worksheet is made overnight for each upload that had a mistake.' },
  { id: 'worksheet_pdf', plan: 'free', category: 'Worksheets & Practice', name: 'Print-ready PDF worksheets',
    description: 'Download any worksheet as a PDF to print.' },
  { id: 'mastery_charts', plan: 'free', category: 'Parent & School', name: 'Mastery charts',
    description: 'Mastery per strand over time, from every graded upload.' },
  // ------------------------------------------------------------- Premium
  { id: 'unlimited_uploads', plan: 'premium', category: 'Uploads & Ingestion', name: 'Unlimited AI checks',
    description: 'No monthly cap on AI homework checks.' },
  { id: 'mastery_forecast', plan: 'premium', category: 'Parent & School', name: 'EQAO level forecast',
    description: 'A Level 1–4 readiness forecast, named for your curriculum.' },
  { id: 'deep_diagnosis', plan: 'premium', category: 'AI Diagnostics', name: 'Deep diagnosis',
    description: 'A slower, deeper look at why each mistake happened, using our most thorough model.' },
  { id: 'affect_telemetry', plan: 'premium', category: 'Affect & Scaffolding', name: 'Handwriting mood signals',
    description: 'Reads cross-outs, cramped writing and hesitation to spot frustration or rushing.' },
  { id: 'deescalation_mode', plan: 'premium', category: 'Affect & Scaffolding', name: 'High-support mode',
    description: 'When frustration shows, practice switches to small steps and a reassuring tone.' },
  { id: 'speed_bump_mode', plan: 'premium', category: 'Affect & Scaffolding', name: 'Slow-down checkpoints',
    description: 'When careless rushing shows, practice adds “check your work” stops.' },
  { id: 'progressive_fade_mode', plan: 'premium', category: 'Affect & Scaffolding', name: 'Adaptive hint fading',
    description: 'Hints fade and problems get harder as mastery and confidence grow.' },
  { id: 'scaffolding_widgets', plan: 'premium', category: 'Worksheets & Practice', name: 'Visual practice tools',
    description: 'Area diagrams, boundary tables, step reordering, sign-tracking boxes and fact sprints.' },
  { id: 'parent_friction_alerts', plan: 'premium', category: 'Parent & School', name: 'Parent frustration alerts and home tips',
    description: 'Tells parents which topics are frustrating, with a simple way to help at home.' },
  { id: 'slides_upload', plan: 'premium', category: 'Uploads & Ingestion', name: 'Practice from slides',
    description: 'Upload PowerPoint decks or long scrolling screenshots and get practice from them.' },
  { id: 'bulk_upload', plan: 'premium', category: 'Uploads & Ingestion', name: 'Bulk upload (up to 25 files)',
    description: 'Drop up to 25 decks, PDFs or screenshots in one go.' },
  { id: 'chrome_extension', plan: 'premium', category: 'Uploads & Ingestion', name: 'Chrome extension quick-capture',
    description: 'Capture a digital assignment from the browser in one click.' },
  { id: 'lms_integration', plan: 'premium', category: 'Parent & School', name: 'Canvas, Brightspace and Teams for Education',
    description: 'Connect your school’s learning system.', comingSoon: true },
  // ----------------------------------------------------------------- Max
  { id: 'textbook_assist', plan: 'max', category: 'Uploads & Ingestion', name: 'Textbook pages and PDF booklets',
    description: 'Upload textbook pages for step-by-step hints that don’t give the answer away.' },
  { id: 'google_classroom', plan: 'max', category: 'Parent & School', name: 'Google Classroom sync',
    description: 'Connect classes, pull in assignments automatically and see class diagnostics.' },
  { id: 'teacher_reports', plan: 'max', category: 'Parent & School', name: 'Teacher class overview and cohort reports',
    description: 'Class-wide trends over time, with class join codes.' },
];

const FEATURE_PLAN = Object.fromEntries(FEATURES.map((f) => [f.id, f.plan])) as Record<Feature, PlanTier>;

/** Records from before Premium and Max say 'pro': that is Premium. */
export function normalizePlan(plan: string | null | undefined): PlanTier {
  if (plan === 'pro') return 'premium';
  return plan === 'premium' || plan === 'max' ? plan : 'free';
}

export function planRank(plan: string | null | undefined): number {
  return PLANS.indexOf(normalizePlan(plan));
}

export function hasFeature(plan: string | null | undefined, feature: Feature): boolean {
  return planRank(plan) >= PLANS.indexOf(FEATURE_PLAN[feature]);
}

export function requiredPlan(feature: Feature): PlanTier {
  return FEATURE_PLAN[feature];
}

export function isPaid(plan: string | null | undefined): boolean {
  return planRank(plan) > 0;
}

/** The 402 detail the API sends for a locked feature (PREMIUM_ONLY / MAX_ONLY), or legacy PRO_ONLY. */
export function isPlanLocked(detail: string | undefined | null): boolean {
  return detail === 'PREMIUM_ONLY' || detail === 'MAX_ONLY' || detail === 'PRO_ONLY';
}
