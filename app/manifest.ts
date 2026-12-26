import type { MetadataRoute } from 'next';

// Web app manifest: lets phones and Chrome install Quark as an app ("Add to Home Screen").
// Built into out/manifest.webmanifest by the static export.
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Quark',
    short_name: 'Quark',
    description: 'The binder that builds itself: send a photo of homework and Quark solves it, finds the mistake and files the page.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FAFAFA', // --boson-canvas, the page background (iPhone/Android splash)
    theme_color: '#e2edfa', // same as viewport.themeColor in app/layout.tsx
    categories: ['education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Add work', short_name: 'Add work', url: '/student?capture=1', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Parent dashboard', short_name: 'Parent', url: '/parent', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
