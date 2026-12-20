import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Nungi-BuildIT ERP',
    short_name: 'Nungi ERP',
    description: 'Estate & Arcade Property Management Command Center',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [
      icons: [
        { src: '/icon', sizes: '192x192', type: 'image/png' },
        { src: '/icon', sizes: '512x512', type: 'image/png' },
       ],
    ],
  }
}
