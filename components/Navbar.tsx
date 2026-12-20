'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BosonLogo from '@/components/boson/BosonLogo';
import { useSiteMenu } from '@/components/site/SiteShell';
import { useRole, type Role } from '@/lib/roleContext';
import { useSession } from '@/lib/session';
import { IS_LIVE } from '@/lib/api';

const OPTIONS: { value: Role; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'parent', label: 'Parent' },
];

/** The header on signed-in pages: the public site's header with the app's own links and the student/parent switch. */
export default function Navbar() {
  const { role, setRole } = useRole();
  const pathname = usePathname();
  const { open, setOpen } = useSiteMenu();
  const { demo, signedIn, profile } = useSession();
  const showAccount = demo || signedIn || Boolean(profile);
  // Dashboards are for signed-in people (or local builds with no API, which show mock data).
  const showDashboard = !IS_LIVE || Boolean(profile);
  const isTeacher = profile?.role === 'teacher';
  // Student/Parent toggle: parents (to see their child's own view) and local demo builds.
  // Testing accounts switch with the bar under the header instead; students and teachers have one view.
  const showToggle = !IS_LIVE || (profile?.role === 'parent' && !profile.tester);
  const dashboardHref = showToggle || !profile ? `/${role}` : `/${profile.role}`;

  const links: [href: string, label: string][] = [
    ...(showDashboard ? [[dashboardHref, 'Dashboard'] as [string, string]] : []),
    ['/reports', 'Reports'],
    ...((demo || isTeacher) && !(showDashboard && isTeacher) ? [['/teacher', 'Teacher'] as [string, string]] : []),
    ...(showAccount ? [['/account', 'Account'] as [string, string]] : []),
    ['/how-it-works', 'How it works'],
    ['/plans', 'Plans'],
    ['/faq', 'Questions'],
  ];

  return (
    <header className="qs-header no-print">
      <div className="qs-wrap qs-header__bar">
        <Link href="/" className="qs-brand" aria-label="Quark by Boson, home">
          <BosonLogo brand="birdbrains" />
          Quark <small>by Boson</small>
        </Link>
        <nav id="qs-nav" className="qs-nav" data-open={open} aria-label="Primary">
          {links.map(([href, label]) => (
            <Link key={label} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
        {showToggle && (
          <div role="radiogroup" aria-label="Switch view" className="qs-switch" data-on={role}>
            {OPTIONS.map(({ value, label }) => (
              <button key={value} type="button" role="radio" aria-checked={role === value} onClick={() => setRole(value, pathname !== '/account')}>
                {label}
              </button>
            ))}
          </div>
        )}
        {IS_LIVE && !profile && <Link href="/#get-started" className="qs-btn qs-btn--line">Sign in</Link>}
        <button id="qs-menu-button" type="button" className="qs-btn qs-menu" aria-expanded={open} aria-controls="qs-nav" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
    </header>
  );
}
