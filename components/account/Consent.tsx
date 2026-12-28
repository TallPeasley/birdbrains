import Link from 'next/link';

const legal = (
  <>
    <Link href="/terms" target="_blank" className="qs-link">Terms of Use</Link>
    <span className="sr-only"> (opens a new tab)</span> and have read the{' '}
    <Link href="/privacy" target="_blank" className="qs-link">privacy page</Link>
    <span className="sr-only"> (opens a new tab)</span>
  </>
);

/** A required tick box with a sentence beside it. The links open a new tab so a half-filled form is not lost. */
export default function Consent({ who, checked, onChange }: {
  who: 'adult' | 'student' | 'teen' | 'child' | 'guardian';
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 text-left text-sm text-slate-700">
      <input type="checkbox" required checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
      <span>
        {who === 'guardian' ? (
          <>I am this student’s parent or guardian. For them, I agree to the {legal}, and I agree to Quark keeping and checking their schoolwork.</>
        ) : who === 'child' ? (
          <>My parent or guardian knows I am signing up. They will read the{' '}
            <Link href="/terms" target="_blank" className="qs-link">Terms of Use</Link><span className="sr-only"> (opens a new tab)</span> and approve my account.</>
        ) : who === 'teen' ? (
          <>My parent or guardian and I agree to the {legal}.</>
        ) : who === 'adult' ? (
          <>I am 18 or older. I agree to the {legal}.</>
        ) : (
          <>I agree to the {legal}.</>
        )}
      </span>
    </label>
  );
}
