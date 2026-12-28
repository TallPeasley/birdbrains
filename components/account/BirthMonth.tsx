'use client';

import { useId, useState } from 'react';

const select = 'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm';
const KEY = 'quark_parent_needed';

/** Under 13, from "YYYY-MM". The day is not asked, so 13 counts once that whole month has passed. The API checks again. */
export function under13(birthMonth: string): boolean {
  const [year, month] = birthMonth.split('-').map(Number);
  const now = new Date();
  return (now.getUTCFullYear() - year) * 12 + now.getUTCMonth() + 1 - month <= 13 * 12;
}

/** Until the tab closes, a child who was told to get a parent can't try again with another date. */
export function rememberParentNeeded() {
  try { window.sessionStorage.setItem(KEY, '1'); } catch { /* storage blocked */ }
}
export function askedForParent(): boolean {
  try { return window.sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

/** Month and year of birth. Says nothing about which ages may sign up. */
export function BirthMonthFields({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const uid = useId();
  const [month, setMonth] = useState(value.slice(5));
  const [year, setYear] = useState(value.slice(0, 4));
  const thisYear = new Date().getFullYear();
  const pick = (y: string, m: string) => {
    setYear(y);
    setMonth(m);
    onChange(y && m ? `${y}-${m}` : '');
  };
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-slate-700">When were you born?</legend>
      <div className="grid grid-cols-2 gap-2">
        <select id={`${uid}-m`} aria-label="Birth month" required value={month} onChange={(e) => pick(year, e.target.value)} className={select}>
          <option value="" disabled>Month</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={String(i + 1).padStart(2, '0')}>
              {new Date(2000, i, 1).toLocaleString('en', { month: 'long' })}
            </option>
          ))}
        </select>
        <select id={`${uid}-y`} aria-label="Birth year" required value={year} onChange={(e) => pick(e.target.value, month)} className={select}>
          <option value="" disabled>Year</option>
          {Array.from({ length: 100 }, (_, i) => <option key={i} value={thisYear - i}>{thisYear - i}</option>)}
        </select>
      </div>
      <p className="mt-1 text-xs text-slate-500">We check this once and don’t keep it.</p>
    </fieldset>
  );
}
