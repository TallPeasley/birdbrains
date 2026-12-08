'use client';

import Link from 'next/link';
import BosonLogo from '@/components/boson/BosonLogo';
import { bosonBrand, type BosonBrandKey } from '@/lib/boson/brands';
import { BRAND_STAGE } from '@/lib/boson/stage';

export interface BosonGlobalHeaderProps {
  /** Which ecosystem pillar this app is. */
  brand: BosonBrandKey;
  /** Where the brand lockup links to. */
  home?: string;
  /** Monospace coordinate badge at the far right, e.g. "QK-01 / STUDENT". */
  coord?: string;
  /** The app's own primary links (rendered in the nav region). */
  nav?: React.ReactNode;
  /** The app's own controls (rendered in the actions region). */
  children?: React.ReactNode;
  /** On small screens, drop nav and actions to a second row. */
  stack?: boolean;
}

/**
 * The shared shell header used by Axiom, Quark and Planck (Boson ecosystem):
 *   [logo + brand name + "by Boson"] | nav … actions | [coordinate]
 * The ecosystem switcher dropdown was removed on 2026-12-08 at Maalik's request; the
 * footer still links to the other Boson apps.
 * The markup and class names match aero-kit/src/aero-shell.js (used by the plain-HTML apps) with aero- renamed to boson-, so all three
 * render from the same stylesheet (app/boson.css).
 */
export default function BosonGlobalHeader({ brand, home = '/', coord, nav, children, stack }: BosonGlobalHeaderProps) {
  const isBoson = brand === 'boson';
  const me = bosonBrand(brand, BRAND_STAGE);

  return (
    <header className={`boson-header no-print${stack ? ' boson-header--stack' : ''}`}>
      <div className="boson-header__bar">
        <Link href={home} className="boson-lockup" aria-label={isBoson ? 'Boson, home' : `${me.name} by Boson, home`}>
          <BosonLogo brand={brand} />
          <span className="boson-lockup__name">{me.name}</span>
          <span className="boson-lockup__by">{isBoson ? 'SYS-00' : 'by Boson'}</span>
        </Link>

        {nav && (
          <nav className="boson-header__nav" aria-label="Primary">
            {nav}
          </nav>
        )}
        {children && <div className="boson-header__actions">{children}</div>}
        {coord && (
          <span className="boson-header__coord" aria-hidden>
            {coord}
          </span>
        )}
      </div>
    </header>
  );
}
