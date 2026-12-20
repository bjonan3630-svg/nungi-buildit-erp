import { ImageResponse } from 'next/og'

export function generateImageMetadata() {
  return [
    { id: '192', size: { width: 192, height: 192 }, contentType: 'image/png' },
    { id: '512', size: { width: 512, height: 512 }, contentType: 'image/png' },
  ]
}

export default function Icon({ id }: { id: string }) {
  const dim = id === '192' ? 192 : 512
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f172a',
          color: '#fbbf24',
          fontSize: Math.round(dim * 0.36),
          fontWeight: 900,
          borderRadius: Math.round(dim * 0.18),
        }}
      >
        NB
      </div>
    ),
    { width: dim, height: dim },
  )
}
