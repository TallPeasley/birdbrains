// How long a family keeps a file. The server counts from the day it is chosen (KEEP_DAYS in backend/birdbrains/api.py).
export type KeepDays = 0 | 30 | 90 | 365;

export const KEEP: [days: KeepDays, label: string][] = [
  [0, 'Until I delete it'],
  [30, '30 days'],
  [90, '90 days'],
  [365, '1 year'],
];

export const longDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
export const inDays = (days: KeepDays) => (days ? new Date(Date.now() + days * 86_400_000).toISOString() : null);
