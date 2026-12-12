import BosonLogo from '@/components/boson/BosonLogo';
import { bosonBrand, bosonSwitcher } from '@/lib/boson/brands';
import { BOSON_URLS, BRAND_STAGE } from '@/lib/boson/stage';

/** Ecosystem strip at the foot of every app in the ecosystem. The brand line is "Quark by Boson" (decided 2026-11-28). */
export default function BosonFooter() {
  const others = bosonSwitcher('birdbrains', BRAND_STAGE, BOSON_URLS).filter((i) => !i.current);
  const bosonUrl = BOSON_URLS.boson || bosonBrand('boson', BRAND_STAGE).url || '/';
  return (
    <footer className="no-print mx-auto max-w-7xl border-t border-line px-4 pb-28 pt-5 sm:px-6 lg:px-8">
      <div className="boson-foot">
        <BosonLogo brand="boson" />
        <span>Quark by Boson</span>
        <span className="boson-foot__sep" aria-hidden>
          /
        </span>
        <a href="/privacy">Privacy</a>
        <a href="/faq">FAQ</a>
        <a href="/faq#feedback">Feedback</a>
        <span className="boson-foot__sep" aria-hidden>
          /
        </span>
        <a href={bosonUrl}>Boson overview</a>
        <span className="boson-foot__sep" aria-hidden>
          /
        </span>
        <span>Also from Boson:</span>
        {others.map((o) => (
          <a key={o.key} href={o.href}>
            {o.name}
          </a>
        ))}
        <span className="boson-coord ml-auto" aria-hidden>
          SYS-00 · BOSON.SUITE
        </span>
      </div>
    </footer>
  );
}
