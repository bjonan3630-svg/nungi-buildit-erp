import React from 'react'

export const metadata = {
  title: 'Nungi-BuildIT ERP — Rental Property & Arcade Management',
  description: 'Commercial Arcade, Apartment & Property Management System for Uganda',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}

