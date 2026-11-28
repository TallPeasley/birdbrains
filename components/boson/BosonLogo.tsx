import { createElement } from 'react';
import { bosonLogo, type BosonBrandKey, type BosonLogoVariant } from '@/lib/boson/brands';
import { BRAND_STAGE } from '@/lib/boson/stage';

export interface BosonLogoProps {
  brand: BosonBrandKey;
  /**
   * kinetic: Series A, the 2.6px monoline mark (kept in the kit, no longer used).
   * isometric: Series B, the 30° axonometric sculpture. Used everywhere (default).
   */
  variant?: BosonLogoVariant;
  /** Width and height in px. Leave unset to let the surrounding CSS size it (28px by default). */
  size?: number;
  /** Accessible name. Leave unset when the brand name is printed next to the logo; it is then decorative. */
  title?: string;
  className?: string;
}

/**
 * The locked Boson master logos (48x48 viewBox). The vector coordinates come from aero-kit/brands.json
 * through lib/boson/brands.ts and are never redrawn here.
 */
export default function BosonLogo({ brand, variant = 'isometric', size, title, className }: BosonLogoProps) {
  const art = bosonLogo(brand, variant, BRAND_STAGE);
  return (
    <svg
      className={`boson-logo${className ? ` ${className}` : ''}`}
      viewBox={art.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      focusable="false"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      {art.nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}
