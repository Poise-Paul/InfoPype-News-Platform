import type { MetadataRoute } from 'next'

/** "Add to home screen" on phones: the InfoPype name and orange "i" icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'InfoPype',
    short_name: 'InfoPype',
    description: 'Africa’s growing news platform.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
