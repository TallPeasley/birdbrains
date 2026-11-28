import { ImageResponse } from 'next/og';

// Link preview card (Google, iMessage, Slack, X, Facebook). Rendered once at build into out/opengraph-image.png,
// and Next adds the og:image / twitter:image tags for every page.
export const dynamic = 'force-static';
export const alt = 'Quark by Boson: see why a math answer went wrong, not just that it did';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LOGO =
  '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><polygon points="24,6 40,15 24,24 8,15" fill="#A855F7"/><polygon points="8,15 24,24 24,42 8,33" fill="#6366F1"/><polygon points="40,15 24,24 24,42 40,33" fill="#3730A3"/><polygon points="34,24 45,27 34,34" fill="#A855F7"/><circle cx="16" cy="24" r="2" fill="#FFFFFF"/><circle cx="16" cy="31" r="2" fill="#A855F7"/></svg>';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 60%, #f3e8ff 100%)',
          color: '#0f172a',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(LOGO)}`} width={88} height={88} alt="" />
          <div style={{ fontSize: 48, fontWeight: 800 }}>Quark</div>
          <div style={{ fontSize: 32, color: '#64748b' }}>by Boson</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>
            See why an answer went wrong, not just that it did.
          </div>
          <div style={{ fontSize: 32, color: '#475569', maxWidth: 1000 }}>
            Snap a photo of handwritten work. Step-by-step mistake diagnosis and practice, K–12 math.
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#3730A3', fontWeight: 700 }}>quark.study</div>
      </div>
    ),
    size,
  );
}
