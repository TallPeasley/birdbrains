import { PLANS, PLAN_NAMES } from '@/lib/plans';
import type { PlanTier } from '@/types/birdBrains';

/** Free / Premium / Max as native radio buttons, so arrow keys work without extra code. */
export default function PlanSwitch({ name, label, value, onChange }: { name: string; label: string; value: PlanTier; onChange: (plan: PlanTier) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border-2 border-[color:var(--ink)] bg-white">
      {PLANS.map((plan) => (
        <label key={plan} className="relative cursor-pointer border-l-2 border-[color:var(--ink)] first:border-l-0">
          <input type="radio" name={name} value={plan} checked={value === plan} onChange={() => onChange(plan)} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          <span className="flex min-h-[44px] items-center px-3.5 text-[1.0625rem] font-bold peer-checked:bg-[color:var(--ink)] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-[5px] peer-focus-visible:outline-[color:var(--ink)] sm:px-5">
            {PLAN_NAMES[plan]}
          </span>
        </label>
      ))}
    </div>
  );
}
