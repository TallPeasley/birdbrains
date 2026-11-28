import { BrandMark, type BrandName } from '@/components/boson/BrandMark';
import type { BosonBrandKey } from '@/lib/boson/brands';

export interface BosonLogoProps {
  brand: BosonBrandKey;
  /**
   * 3d: the isometric mark for 28px and up (navbar, switcher cards). Default.
   * 2d: the flat mark for 16-20px spots (switcher pill, footer link).
   * 'isometric' / 'origami' / 'kinetic' are the old aero-kit names, kept so older callers still work.
   */
  variant?: '2d' | '3d' | 'isometric' | 'origami' | 'kinetic';
  /** Width and height in px. Leave unset to let the surrounding CSS size it (28px by default). */
  size?: number;
  /** Accessible name. Leave unset when the brand name is printed next to the logo; it is then decorative. */
  title?: string;
  className?: string;
}

/** The pillar key 'birdbrains' is Quark. */
const MARK: Record<BosonBrandKey, BrandName> = { boson: 'boson', axiom: 'axiom', birdbrains: 'quark', planck: 'planck' };

/** The locked Boson v2.1 marks (Boson B3, Axiom A1, Quark Q7, Planck P5) from components/boson/BrandMark.tsx. */
export default function BosonLogo({ brand, variant = '3d', size, title, className }: BosonLogoProps) {
  return (
    <BrandMark
      brand={MARK[brand]}
      variant={variant === '3d' || variant === 'isometric' ? '3d' : '2d'}
      size={size}
      decorative={!title}
      className={`boson-logo${className ? ` ${className}` : ''}`}
    />
  );
}
