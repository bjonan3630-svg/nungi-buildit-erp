import { ImageResponse } from 'next/og'

export const size = { width: 512, height: 512 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f172a',
          color: '#fbbf24',
          fontSize: 180,
          fontWeight: 900,
          borderRadius: 96,
        }}
      >
        NB
      </div>
    ),
    { ...size },
  )
}
