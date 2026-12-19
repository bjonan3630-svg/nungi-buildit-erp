import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

async function sendBrevoOTP(toEmail: string, fullName: string, code: string) {
  if (!process.env.BREVO_API_KEY || !process.env.GMAIL_USER) {
    throw new Error('BREVO_API_KEY or GMAIL_USER is missing in Render Environment.')
  }
  const brevoEndpoint = 'https://' + 'api.' + 'brevo.com' + '/v3/smtp/email'
  const res = await fetch(brevoEndpoint, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Nungi-BuildIT ERP', email: process.env.GMAIL_USER },
      to: [{ email: toEmail, name: fullName }],
      subject: `${code} is your Nungi-BuildIT ERP verification code`,
      htmlContent: `<p>Hello <strong>${fullName}</strong>,</p><p>Your Nungi-BuildIT ERP verification OTP is:</p><h2 style="letter-spacing:4px;color:#0f172a;">${code}</h2><p>This code expires in 15 minutes.</p>`,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.message || `Brevo API error (${res.status})`)
  }
}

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

      await sendBrevoOTP(userDoc.email, userDoc.fullName, newCode)
      return NextResponse.json({ ok: true, message: `A new 6-digit OTP was sent to ${userDoc.email}.` })
    }

    const storedCode = String(userDoc.otpCode || '').trim()
    if (!storedCode) {
      return NextResponse.json(
        { error: 'No active OTP found on your account. Tap "Resend OTP Code" to get a fresh code.' },
        { status: 400 },
      )
    }

    if (String(code || '').trim() !== storedCode) {
      return NextResponse.json({ error: 'Invalid OTP code. Please enter the latest 6-digit code from your email.' }, { status: 400 })
    }

    if (userDoc.otpExpiresAt && new Date(userDoc.otpExpiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: 'OTP has expired. Tap "Resend OTP Code" for a fresh code.' }, { status: 400 })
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
