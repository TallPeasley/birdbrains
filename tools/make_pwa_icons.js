// Draws the Quark app icons (home screen, install prompt, favicon) into public/icons/.
// Run after changing the logo:  node tools/make_pwa_icons.js
// The marks are the locked Boson v2.1 Quark Q7 logos, copied unchanged from boson-kit/src/assets/logos/:
//   tools/brand/quark-3d.svg  home screen and install icons (28px and up, per the Boson design sheet)
//   tools/brand/quark-2d.svg  favicons (16-32px); app/icon.svg is the same file, served by Next.js as the tab icon
// Each is centred on a white tile and rasterized with sharp, which Next.js already installs; the PNGs are committed.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'icons');
const TILE = '#FFFFFF'; // matches the white header the app opens to

function load(file) {
  const logo = fs.readFileSync(path.join(ROOT, 'tools', 'brand', file), 'utf8');
  return logo.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
}
// Each mark's artwork bounds inside its 64x64 viewBox (strokes included), so it sits centred on the tile.
const MARKS = {
  '3d': { inner: load('quark-3d.svg'), art: { x: 10, y: 14, w: 44, h: 43 } },
  '2d': { inner: load('quark-2d.svg'), art: { x: 8.5, y: 8.5, w: 47, h: 47 } },
};

// glyph: share of the tile the mark's wider side fills; radius: corner rounding (0 = full-bleed square).
function svg({ size, glyph, radius, mark }) {
  const { inner, art } = MARKS[mark];
  const k = (size * glyph) / Math.max(art.w, art.h);
  const tx = size / 2 - (art.x + art.w / 2) * k;
  const ty = size / 2 - (art.y + art.h / 2) * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size * radius}" fill="${TILE}"/>
  <g transform="translate(${tx.toFixed(3)} ${ty.toFixed(3)}) scale(${k.toFixed(5)})" fill="none">${inner}</g>
</svg>`;
}

const ICONS = [
  // Android/desktop "any" icon: rounded tile.
  { file: 'icon-192.png', size: 192, glyph: 0.68, radius: 0.22, mark: '3d' },
  { file: 'icon-512.png', size: 512, glyph: 0.68, radius: 0.22, mark: '3d' },
  // Maskable: full bleed, mark inside the 80% safe circle so any mask shape keeps it whole.
  { file: 'icon-maskable-192.png', size: 192, glyph: 0.52, radius: 0, mark: '3d' },
  { file: 'icon-maskable-512.png', size: 512, glyph: 0.52, radius: 0, mark: '3d' },
  // iPhone home screen: full-bleed square, iOS rounds the corners itself.
  { file: 'apple-touch-icon.png', size: 180, glyph: 0.66, radius: 0, mark: '3d' },
  { file: 'favicon-32.png', size: 32, glyph: 0.86, radius: 0.22, mark: '2d' },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'icon.svg'), svg({ size: 48, glyph: 0.86, radius: 0.22, mark: '2d' }));
  for (const icon of ICONS) {
    // Render at 4x then downscale for crisp edges at small sizes.
    await sharp(Buffer.from(svg(icon)), { density: 72 * 4 })
      .resize(icon.size, icon.size)
      .png()
      .toFile(path.join(OUT, icon.file));
    console.log('wrote', icon.file);
  }
})();
