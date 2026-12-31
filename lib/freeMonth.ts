/** Free months of Premium started with a code. The rules live in backend/birdbrains/offers.py. */

/** "January 29, 2027", in the reader's own time zone. */
export function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
}

export const FREE_MONTH_ERRORS: Record<string, string> = {
  FREE_MONTH_USED: 'This account has already had its free month. Each account gets one.',
  ALREADY_COVERED: 'This account already has Premium or Max, on its own or through a linked account, so there is nothing to add.',
  CODE_UNKNOWN: 'We don’t know that code. Check it against the post or message it came from.',
  CODE_ENDED: 'All the free months on this code have been taken.',
};

const APPS: [RegExp, string][] = [
  [/Instagram|Barcelona/i, 'Instagram'],
  [/musical_ly|BytedanceWebview|TikTok|trill_/i, 'TikTok'],
  [/FBAN|FBAV|FB_IAB/i, 'Facebook'],
];

/** The app whose built-in browser this is, if any. Google refuses sign-in inside those. */
export function insideApp(userAgent: string): string | null {
  return APPS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
}
