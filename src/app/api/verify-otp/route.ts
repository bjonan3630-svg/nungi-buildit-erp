import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { action, userId, code } = await req.json()
    if (!userId) return NextResponse.json({ error: 'Missing user ID' }, { status: 400 })

    const userDoc: any = await payload.findByID({
      collection: 'users',
      id: Number(userId),
      overrideAccess: true,
    })
    if (!userDoc) return NextResponse.json({ error: 'Account not found' }, { status: 404 })

    if (action === 'resend') {
      const newCode = String(Math.floor(100000 + Math.random() * 900000))
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

      await payload.update({
        collection: 'users',
        id: userDoc.id,
        data: { otpCode: newCode, otpExpiresAt: expiresAt },
        overrideAccess: true,
      })

      if (process.env.RESEND_API_KEY) {
        await fetch('https://resend.com', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.OTP_FROM_EMAIL || 'Nungi-BuildIT ERP <onboarding@resend.dev>',
            to: [userDoc.email],
            subject: `${newCode} is your new Nungi-BuildIT ERP verification code`,
            html: `<p>Hello <strong>${userDoc.fullName}</strong>,</p><p>Your new verification OTP is:</p><h2 style="letter-spacing:4px;">${newCode}</h2><p>Expires in 15 minutes.</p>`,
          }),
        })
      }
      return NextResponse.json({ ok: true, message: `A new 6-digit OTP was sent to ${userDoc.email}.` })
    }

    if (!code || String(code).trim() !== String(userDoc.otpCode || '').trim()) {
      return NextResponse.json({ error: 'Invalid OTP code. Please check your email and try again.' }, { status: 400 })
    }

    if (userDoc.otpExpiresAt && new Date(userDoc.otpExpiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: 'OTP has expired. Click "Resend OTP" for a fresh code.' }, { status: 400 })
    }

    await payload.update({
      collection: 'users',
      id: userDoc.id,
      data: { emailVerified: true, otpCode: null, otpExpiresAt: null },
      overrideAccess: true,
    })

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Verification failed' }, { status: 500 })
  }
}
