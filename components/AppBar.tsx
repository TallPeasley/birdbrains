'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRole, type Role } from '@/lib/roleContext';
import { useSession } from '@/lib/session';
import { IS_LIVE } from '@/lib/api';

const ROLES: [Role, string][] = [['student', 'Student'], ['parent', 'Parent']];

export interface AppBarItem {
  label: string;
  current: boolean;
  /** A page to go to, or (on the demo page) something to show. */
  go: string | (() => void);
}

/** The bar under the header on dashboard pages: the app's own pages on the left, student or parent on the right. */
export function AppBarView({ items, role, onRole }: { items: AppBarItem[]; role?: Role; onRole: (role: Role) => void }) {
  return (
    <div className="qs-appbar no-print">
      <div className="qs-wrap">
        <nav aria-label="Dashboard">
          {items.map(({ label, current, go }) =>
            typeof go === 'string' ? (
              <Link key={label} href={go} aria-current={current ? 'page' : undefined}>{label}</Link>
            ) : (
              <button key={label} type="button" aria-current={current ? 'page' : undefined} onClick={go}>{label}</button>
            ),
          )}
        </nav>
        {role && (
          <div role="radiogroup" aria-label="Switch view" className="qs-switch" data-on={role}>
            {ROLES.map(([value, label]) => (
              <button key={value} type="button" role="radio" aria-checked={role === value} onClick={() => onRole(value)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** The bar for a signed-in visitor (or a local build with no API, which shows sample data). Nobody else sees it. */
export default function AppBar() {
  const { role, setRole } = useRole();
  const pathname = usePathname();
  const { demo, profile } = useSession();
  if (IS_LIVE && !profile) return null;

  // Parents can look at their child's own view. Testing accounts switch with the bar above; students and teachers have one view.
  const canSwitch = !IS_LIVE || (profile?.role === 'parent' && !profile.tester);
  const home = canSwitch || !profile ? `/${role}` : `/${profile.role}`;
  const pages: [string, string][] = [
    [home, 'Overview'],
    ['/reports', 'Reports'],
    ...(demo ? [['/teacher', 'Teacher'] as [string, string]] : []),
    ['/account', 'Account'],
    ['/report-bug', 'Report a bug'],
  ];
  return (
    <AppBarView
      items={pages.map(([go, label]) => ({ go, label, current: pathname === go }))}
      role={canSwitch ? role : undefined}
      onRole={(next) => setRole(next, pathname !== '/account')}
    />
  );
}
