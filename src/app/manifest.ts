import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'مدرستي - لوحة الحائط المدرسية',
    short_name: 'مدرستي',
    description: 'لوحة الحائط المدرسية التفاعلية للمفقودات والمقترحات والشكاوى',
    start_url: '/',
    display: 'standalone',
    background_color: '#F6F1E7',
    theme_color: '#5B6B3A',
    orientation: 'portrait',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
