/**
 * Where people send feedback about Quark: the site's own form (app/feedback), which the
 * API's thank-you email also links to. NEXT_PUBLIC_FEEDBACK_URL can point elsewhere.
 */
export const FEEDBACK_URL = process.env.NEXT_PUBLIC_FEEDBACK_URL || '/feedback';
