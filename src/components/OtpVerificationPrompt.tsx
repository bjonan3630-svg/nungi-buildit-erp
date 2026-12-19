'use client'

import React, { useState } from 'react'

export function OtpVerificationPrompt({
  user,
  onVerified,
  onLogout,
}: {
  user: any
  onVerified: () => void
  onLogout: () => void
}) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')
    try {
      const res = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', userId: user.id, code }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error || 'Invalid OTP')
      else onVerified()
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setResending(true)
    setError('')
    setInfo('')
    try {
      const res = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resend', userId: user.id }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error || 'Could not resend OTP')
      else setInfo(data.message || 'OTP resent!')
    } finally {
      setResending(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
      <form onSubmit={handleVerify} style={{ width: '100%', maxWidth: '400px', backgroundColor: '#1e293b', color: '#fff', padding: '28px', borderRadius: '14px', borderTop: '4px solid #f59e0b' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fbbf24' }}>SECURITY VERIFICATION</div>
        <h2 style={{ margin: '4px 0 8px 0', fontSize: '1.3rem' }}>Verify Your Email OTP</h2>
        <p style={{ margin: '0 0 18px 0', fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.5 }}>
          We sent a 6-digit verification code to <strong style={{ color: '#fff' }}>{user.email}</strong>. Enter it below to activate your account.
        </p>

        {error && <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '9px 11px', borderRadius: '7px', fontSize: '0.82rem', marginBottom: '12px' }}>{error}</div>}
        {info && <div style={{ backgroundColor: '#14532d', color: '#bbf7d0', padding: '9px 11px', borderRadius: '7px', fontSize: '0.82rem', marginBottom: '12px' }}>{info}</div>}

        <input
          required
          maxLength={6}
          inputMode="numeric"
          placeholder="Enter 6-digit OTP"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fbbf24', fontSize: '1.25rem', fontWeight: 800, letterSpacing: '0.35em', textAlign: 'center', marginBottom: '14px', boxSizing: 'border-box' }}
        />

        <button type="submit" disabled={loading || code.length < 6} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, fontSize: '0.94rem', cursor: 'pointer', marginBottom: '12px' }}>
          {loading ? 'Verifying...' : 'Verify & Open Dashboard'}
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
          <button type="button" onClick={handleResend} disabled={resending} style={{ background: 'none', border: 'none', color: '#38bdf8', fontWeight: 600, cursor: 'pointer', padding: 0 }}>
            {resending ? 'Sending...' : 'Resend OTP Code'}
          </button>
          <button type="button" onClick={onLogout} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: 0 }}>
            Sign Out
          </button>
        </div>
      </form>
    </div>
  )
}
