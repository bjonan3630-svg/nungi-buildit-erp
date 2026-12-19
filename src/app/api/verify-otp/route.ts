import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

async function sendGmailOTP(toEmail: string, fullName: string, code: string) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return
  const nodemailer = await import('nodemailer')
  const transporter = nodemailer.default.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  })
  await transporter.sendMail({
    from: `"Nungi-BuildIT ERP" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: `${code} is your Nungi-BuildIT ERP verification code`,
    html: `<p>Hello <strong>${fullName}</strong>,</p><p>Your Nungi-BuildIT ERP verification OTP is:</p><h2 style="letter-spacing:4px;color:#0f172a;">${code}</h2><p>This code expires in 15 minutes.</p>`,
  })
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

      await sendGmailOTP(userDoc.email, userDoc.fullName, newCode)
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
