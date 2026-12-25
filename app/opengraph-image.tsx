import { ImageResponse } from 'next/og';

// Link preview card (Google, iMessage, Slack, X, Facebook). Rendered once at build into out/opengraph-image.png,
// and Next adds the og:image / twitter:image tags for every page.
export const dynamic = 'force-static';
export const alt = 'Quark by Boson: the binder that builds itself, and the solver that shows its work, from kindergarten to Grade 12';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LOGO =
  '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><polygon points="24,6 40,15 24,24 8,15" fill="#A855F7"/><polygon points="8,15 24,24 24,42 8,33" fill="#6366F1"/><polygon points="40,15 24,24 24,42 40,33" fill="#3730A3"/><polygon points="34,24 45,27 34,34" fill="#A855F7"/><circle cx="16" cy="24" r="2" fill="#FFFFFF"/><circle cx="16" cy="31" r="2" fill="#A855F7"/></svg>';

const INK = '#14233f';
const RED = '#b92c19';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#e2edfa', color: INK }}>
        {/* Squared paper */}
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
          {Array.from({ length: 40 }, (_, i) => <rect key={`v${i}`} x={i * 30} y="0" width="1" height="630" fill={i % 5 ? '#cbddf2' : '#a9c7ea'} />)}
          {Array.from({ length: 21 }, (_, i) => <rect key={`h${i}`} x="0" y={i * 30} width="1200" height="1" fill={i % 5 ? '#cbddf2' : '#a9c7ea'} />)}
          <path d="M560 168C430 152 78 152 62 196C48 246 190 262 330 260C480 258 590 238 578 196C572 178 530 166 480 160" stroke={RED} strokeWidth="6" fill="none" strokeLinecap="round" />
        </svg>
        <div style={{ position: 'absolute', left: 90, top: 78, display: 'flex', fontSize: 44 }}>y = 2(x² + 6x + 9 − 9) + 5</div>
        <div style={{ position: 'absolute', left: 90, top: 178, display: 'flex', fontSize: 44 }}>y = 2(x + 3)² − 9 + 5</div>
        <div style={{ position: 'absolute', left: 640, top: 182, display: 'flex', fontSize: 38, color: RED }}>−9 × 2 = −18</div>
        <div style={{ position: 'absolute', left: 86, top: 320, display: 'flex', fontSize: 96, fontWeight: 800, lineHeight: 1, letterSpacing: -4, width: 900 }}>
          The binder that builds itself.
        </div>
        <div style={{ position: 'absolute', left: 90, right: 90, top: 552, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 30 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/svg+xml;utf8,${encodeURIComponent(LOGO)}`} width={44} height={44} alt="" />
            Quark by Boson
          </div>
          <div style={{ display: 'flex' }}>quark.study</div>
        </div>
      </div>
    ),
    size,
  );
}
