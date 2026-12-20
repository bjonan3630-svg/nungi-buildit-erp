import React from 'react'

export const metadata = {
  export const metadata = {
    title: 'Nungi-BuildIT ERP',
    description: 'Estate & Arcade Property Management Command Center',
    manifest: '/manifest.webmanifest',
}

}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}

