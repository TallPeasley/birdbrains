// Draws the Quark app icons (home screen, install prompt, favicon) into public/icons/.
// Run after changing the logo:  node tools/make_pwa_icons.js
// The mark is the locked Boson isometric logo in app/icon.svg (never redrawn here), centred on a
// white tile. Rasterized with sharp, which Next.js already installs; the PNGs are committed.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'icons');
const TILE = '#FFFFFF'; // matches the white header the app opens to

const logo = fs.readFileSync(path.join(ROOT, 'app', 'icon.svg'), 'utf8');
const inner = logo.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
// The artwork's bounds inside its 48x48 viewBox (the right-hand wing makes it sit off centre).
const ART = { x: 8, y: 6, w: 37, h: 36 };

// glyph: share of the tile the mark's wider side fills; radius: corner rounding (0 = full-bleed square).
function svg({ size, glyph, radius }) {
  const k = (size * glyph) / Math.max(ART.w, ART.h);
  const tx = size / 2 - (ART.x + ART.w / 2) * k;
  const ty = size / 2 - (ART.y + ART.h / 2) * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size * radius}" fill="${TILE}"/>
  <g transform="translate(${tx.toFixed(3)} ${ty.toFixed(3)}) scale(${k.toFixed(5)})">${inner}</g>
</svg>`;
}

const ICONS = [
  // Android/desktop "any" icon: rounded tile.
  { file: 'icon-192.png', size: 192, glyph: 0.68, radius: 0.22 },
  { file: 'icon-512.png', size: 512, glyph: 0.68, radius: 0.22 },
  // Maskable: full bleed, mark inside the 80% safe circle so any mask shape keeps it whole.
  { file: 'icon-maskable-192.png', size: 192, glyph: 0.52, radius: 0 },
  { file: 'icon-maskable-512.png', size: 512, glyph: 0.52, radius: 0 },
  // iPhone home screen: full-bleed square, iOS rounds the corners itself.
  { file: 'apple-touch-icon.png', size: 180, glyph: 0.66, radius: 0 },
  { file: 'favicon-32.png', size: 32, glyph: 0.86, radius: 0.22 },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'icon.svg'), svg({ size: 48, glyph: 0.86, radius: 0.22 }));
  for (const icon of ICONS) {
    // Render at 4x then downscale for crisp edges at small sizes.
    await sharp(Buffer.from(svg(icon)), { density: 72 * 4 })
      .resize(icon.size, icon.size)
      .png()
      .toFile(path.join(OUT, icon.file));
    console.log('wrote', icon.file);
  }
})();
