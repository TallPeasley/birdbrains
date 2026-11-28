'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import BosonLogo from '@/components/boson/BosonLogo';
import { bosonBrand, bosonSwitcher, type BosonBrandKey } from '@/lib/boson/brands';
import { BOSON_URLS, BRAND_STAGE } from '@/lib/boson/stage';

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
 *   [ecosystem switcher pill] | [logo + brand name + "by Boson"] | nav … actions | [coordinate]
 * The markup and class names match aero-kit/src/aero-shell.js (used by the plain-HTML apps) with aero- renamed to boson-, so all three
 * render from the same stylesheet (app/boson.css).
 */
export default function BosonGlobalHeader({ brand, home = '/', coord, nav, children, stack }: BosonGlobalHeaderProps) {
  const isBoson = brand === 'boson';
  const me = bosonBrand(brand, BRAND_STAGE);
  const items = bosonSwitcher(brand, BRAND_STAGE, BOSON_URLS);
  const bosonUrl = isBoson ? home : BOSON_URLS.boson || bosonBrand('boson', BRAND_STAGE).url || '/';
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const links = Array.from(box.current?.querySelectorAll<HTMLAnchorElement>('.boson-switcher__item') ?? []);
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'Escape' && open) {
      setOpen(false);
      pill.current?.focus();
    } else if (e.key === 'ArrowDown' && links.length) {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => box.current?.querySelector<HTMLAnchorElement>('.boson-switcher__item')?.focus());
      } else {
        links[(at + 1) % links.length].focus();
      }
    } else if (e.key === 'ArrowUp' && open && links.length) {
      e.preventDefault();
      links[(at - 1 + links.length) % links.length].focus();
    }
  };

  return (
    <header className={`boson-header no-print${stack ? ' boson-header--stack' : ''}`}>
      <div className="boson-header__bar">
        <div
          className="boson-switcher"
          ref={box}
          onKeyDown={onKeyDown}
          onBlur={(e) => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
          }}
        >
          <button
            ref={pill}
            type="button"
            className="boson-switcher__pill"
            aria-haspopup="true"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label="Boson ecosystem: switch app"
            onClick={() => setOpen((v) => !v)}
          >
            <BosonLogo brand="boson" variant="2d" />
            <span className="boson-switcher__label">Boson</span>
            <svg className="boson-switcher__chev" viewBox="0 0 10 10" fill="none" aria-hidden>
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="boson-switcher__menu" id={menuId} hidden={!open}>
            <p className="boson-switcher__head">
              <span>Boson ecosystem</span>
              <span>SYS-00</span>
            </p>
            {items.map((i) => (
              <a
                key={i.key}
                className="boson-switcher__item"
                href={i.current ? home : i.href}
                data-boson-brand={i.paletteKey}
                aria-current={i.current ? 'true' : undefined}
              >
                <BosonLogo brand={i.key} />
                <span>
                  <span className="boson-switcher__name">{i.name}</span>
                  <span className="boson-switcher__role">{i.role}</span>
                </span>
                <span className="boson-switcher__meta">
                  {i.current && <span className="boson-switcher__here">Here</span>}
                  <span>{i.domain}</span>
                </span>
              </a>
            ))}
            <a className="boson-switcher__foot" href={bosonUrl} aria-current={isBoson ? 'true' : undefined}>
              <BosonLogo brand="boson" variant="2d" />
              <span>One system, three tools.</span>
              <span className="boson-switcher__foot-go">{isBoson ? 'Here' : 'Overview →'}</span>
            </a>
          </div>
        </div>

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
