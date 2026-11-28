import type { BosonBrandKey } from './brands';

/**
 * Brand stage, fixed at build time.
 *   NEXT_PUBLIC_BRAND_STAGE="axiom-internal"  previews the Axiom (axiom.boson.systems) identity for the tutoring network.
 *   The switcher always shows Axiom now; the stage no longer swaps in Swift Skills.
 */
export const BRAND_STAGE = process.env.NEXT_PUBLIC_BRAND_STAGE ?? '';

/** Link overrides for the ecosystem switcher, so local previews can point at each other. Unset in production. */
export const BOSON_URLS: Partial<Record<BosonBrandKey, string>> = {
  boson: process.env.NEXT_PUBLIC_BOSON_URL_BOSON || undefined,
  axiom: process.env.NEXT_PUBLIC_BOSON_URL_AXIOM || undefined,
  birdbrains: process.env.NEXT_PUBLIC_BOSON_URL_BIRDBRAINS || undefined,
  planck: process.env.NEXT_PUBLIC_BOSON_URL_PLANCK || undefined,
};
