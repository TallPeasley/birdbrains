'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import BosonLogo from '@/components/boson/BosonLogo';
import TesterBar from '@/components/TesterBar';
import { useSession } from '@/lib/session';
import { useRole } from '@/lib/roleContext';
import { IS_LIVE } from '@/lib/api';
import { bosonBrand, bosonSwitcher } from '@/lib/boson/brands';
import { BOSON_URLS, BRAND_STAGE } from '@/lib/boson/stage';

const NAV = [
  ['/how-it-works', 'How it works'],
  ['/demo', 'Demo'],
  ['/subjects', 'Subjects'],
  ['/families', 'Families'],
  ['/schools', 'Schools'],
  ['/plans', 'Plans'],
  ['/faq', 'Questions'],
] as const;

/** Pages inside the dashboard, where the Dashboard button is filled in. */
const APP_PAGES = ['/dashboard', '/signup', '/student', '/parent', '/teacher', '/reports', '/account', '/upload', '/practice'];

/** Each page sits on its own paper; home takes the colour of the subject on show. */
const PAPER: Record<string, string> = {
  '/families': 'physics',
  '/schools': 'biology',
  '/plans': 'chemistry',
  '/privacy': 'english',
  '/terms': 'english',
  '/faq': 'history',
  '/free-month': 'physics',
};

/** The tutoring business was renamed; the shared brand list still has the old name. */
const TUTORING: [string, string] = ['https://axiomatics.ca', 'Axiomatics tutoring'];

/** Header, main and footer for the public pages. The signed-in app has its own in app/(app)/layout.tsx. */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="qs" data-paper={PAPER[pathname]}>
      <SiteHeader />
      <TesterBar />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}

/** The phone menu: closes on a new page and on Escape. */
function useSiteMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      document.getElementById('qs-menu-button')?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return { open, setOpen };
}

/**
 * The one header, the same on every page: public, signed-in and demo. The Dashboard button is also the way to log in:
 * until we know who is here it leads to /dashboard, which checks for a sign-in and shows Log in and Sign up if there is none.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { open, setOpen } = useSiteMenu();
  const { profile } = useSession();
  const { role } = useRole();
  const dashboard = profile ? `/${profile.role === 'parent' ? role : profile.role}` : IS_LIVE ? '/dashboard' : `/${role}`;
  const onDashboard = APP_PAGES.includes(pathname);

  return (
    <header className="qs-header no-print">
      <div className="qs-wrap qs-header__bar">
        <Link href="/" className="qs-brand" aria-label="Quark, home">
          <BosonLogo brand="birdbrains" />
          Quark
        </Link>
        <nav id="qs-nav" className="qs-nav" data-open={open} aria-label="Primary">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
        <Link href={dashboard} className="qs-btn qs-btn--line" aria-current={onDashboard ? 'page' : undefined}>
          Dashboard
        </Link>
        <button id="qs-menu-button" type="button" className="qs-btn qs-menu" aria-expanded={open} aria-controls="qs-nav" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const others = bosonSwitcher('birdbrains', BRAND_STAGE, BOSON_URLS).filter((i) => !i.current);
  const bosonUrl = BOSON_URLS.boson || bosonBrand('boson', BRAND_STAGE).url || '/';
  return (
    <footer className="qs-footer no-print">
      <div className="qs-wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <p className="text-3xl font-extrabold tracking-tight">Quark</p>
          <p className="mt-3 max-w-sm">Results are made automatically and can be wrong. Check anything that matters with a teacher.</p>
        </div>
        <FooterList title="Quark" links={[['/how-it-works', 'Try the sample'], ['/demo', 'Demo dashboard'], ['/subjects', 'Subjects and curricula'], ['/plans', 'Plans']]} />
        <FooterList title="For you" links={[['/families', 'Students and parents'], ['/schools', 'Teachers and schools'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms of Use'], ['/faq', 'Questions'], ['/faq#feedback', 'Send feedback'], ['/report-bug', 'Report a bug']]} />
        <FooterList title="More from Boson" links={[[bosonUrl, 'Boson overview'], ...others.map((o) => (o.key === 'axiom' ? TUTORING : [o.href, o.name]) as [string, string])]} />
      </div>
    </footer>
  );
}

function FooterList({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="font-bold">{title}</p>
      <ul className="mt-2">
        {links.map(([href, label]) => (
          <li key={label}>{href.startsWith('/') ? <Link href={href}>{label}</Link> : <a href={href}>{label}</a>}</li>
        ))}
      </ul>
    </div>
  );
}
