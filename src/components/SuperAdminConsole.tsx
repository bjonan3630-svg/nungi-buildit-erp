'use client'

import React, { useEffect, useState } from 'react'

export function SuperAdminConsole({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    companyOrEstateName: '',
    role: 'landlord',
    landlordAccount: '',
    subscriptionStatus: 'active',
  })

  async function loadAccounts() {
    setLoading(true)
    try {
      const res = await fetch('/api/users?limit=500&sort=-createdAt', { credentials: 'include' })
      const data = await res.json()
      setAccounts(data.docs || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAccounts()
  }, [])

  const landlords = accounts.filter((a) => a.role === 'landlord')
  const managers = accounts.filter((a) => a.role === 'manager')
  const filtered = accounts.filter((a) => {
    if (a.role === 'admin') return false
    if (statusFilter !== 'all' && a.subscriptionStatus !== statusFilter) return false
    if (!search.trim()) return true
    return JSON.stringify(a).toLowerCase().includes(search.toLowerCase())
  })

  function openUserProfile(acc: any) {
    const lid = typeof acc.landlordAccount === 'object' ? acc.landlordAccount?.id : acc.landlordAccount
    setEditingUser({
      id: acc.id,
      fullName: acc.fullName || '',
      email: acc.email || '',
      phone: acc.phone || '',
      companyOrEstateName: acc.companyOrEstateName || '',
      role: acc.role || 'landlord',
      landlordAccount: lid ? String(lid) : '',
      subscriptionStatus: acc.subscriptionStatus || 'active',
      createdAt: acc.createdAt,
      newPassword: '',
    })
    setBanner(null)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setBanner(null)
    try {
      const body: any = { ...form }
      if (form.role === 'manager' && form.landlordAccount) body.landlordAccount = Number(form.landlordAccount)
      else delete body.landlordAccount

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        setBanner({ type: 'err', text: data?.errors?.[0]?.message || 'Could not create account.' })
      } else {
        setBanner({ type: 'ok', text: `Created account for ${form.fullName}!` })
        setShowCreate(false)
        setForm({ fullName: '', email: '', password: '', phone: '', companyOrEstateName: '', role: 'landlord', landlordAccount: '', subscriptionStatus: 'active' })
        await loadAccounts()
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!editingUser) return
    setSaving(true)
    setBanner(null)
    try {
      const body: any = {
        fullName: editingUser.fullName,
        email: editingUser.email,
        phone: editingUser.phone,
        companyOrEstateName: editingUser.companyOrEstateName,
        role: editingUser.role,
        subscriptionStatus: editingUser.subscriptionStatus,
      }
      if (editingUser.role === 'manager' && editingUser.landlordAccount) {
        body.landlordAccount = Number(editingUser.landlordAccount)
      }
      if (editingUser.newPassword && editingUser.newPassword.trim().length >= 6) {
        body.password = editingUser.newPassword.trim()
      }

      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        setBanner({ type: 'err', text: data?.errors?.[0]?.message || 'Could not update profile.' })
      } else {
        setBanner({ type: 'ok', text: `Updated profile for ${editingUser.fullName}.` })
        setEditingUser(null)
        await loadAccounts()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(acc: any) {
    const next = acc.subscriptionStatus === 'suspended' ? 'active' : 'suspended'
    setBanner(null)
    try {
      const res = await fetch(`/api/users/${acc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ subscriptionStatus: next }),
      })
      const data = await res.json()
      if (!res.ok) {
        setBanner({ type: 'err', text: data?.errors?.[0]?.message || `Failed to update status (${res.status}).` })
      } else {
        setBanner({ type: 'ok', text: `${acc.companyOrEstateName || acc.fullName} is now ${next.toUpperCase()}.` })
        await loadAccounts()
      }
    } catch {
      setBanner({ type: 'err', text: 'Network error while updating subscription status.' })
    }
  }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
      <aside style={{ width: '220px', backgroundColor: '#0f172a', color: '#fff', padding: '18px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <div style={{ fontWeight: 800, color: '#fbbf24', marginBottom: '16px' }}>NUNGI-BUILDIT ADMIN</div>
          <div style={{ padding: '9px 12px', borderRadius: '8px', backgroundColor: '#1e293b', color: '#fbbf24', fontWeight: 700, fontSize: '0.86rem' }}>🏢 Subscribers</div>
        </div>
        <button type="button" onClick={onLogout} style={{ padding: '8px', borderRadius: '7px', border: '1px solid #475569', background: 'transparent', color: '#f87171', cursor: 'pointer' }}>
          Sign Out ({user.fullName})
        </button>
      </aside>

      <main style={{ flex: 1, padding: '24px', maxWidth: '1060px', margin: '0 auto', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Subscriber Accounts &amp; Licensing</h1>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Click any account row to open and edit their user profile</div>
          </div>
          <button type="button" onClick={() => { setShowCreate(!showCreate); setBanner(null) }} style={{ padding: '9px 15px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            + New Subscriber
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>ACTIVE LANDLORDS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a' }}>{landlords.filter((l) => l.subscriptionStatus === 'active').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>FREE TRIALS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d97706' }}>{landlords.filter((l) => l.subscriptionStatus === 'trial').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>SUSPENDED</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#dc2626' }}>{landlords.filter((l) => l.subscriptionStatus === 'suspended').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>CARETAKERS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>{managers.length}</div></div>
        </div>

        {banner && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: banner.type === 'ok' ? '#dcfce7' : '#fee2e2', color: banner.type === 'ok' ? '#166534' : '#991b1b', marginBottom: '14px', fontWeight: 600, fontSize: '0.86rem' }}>
            {banner.text}
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '10px', border: '1px solid #cbd5e1', marginBottom: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
            <input required placeholder="Full Name *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <input required type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <input required type="password" placeholder="Password *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <input placeholder="Estate / Arcade Name" value={form.companyOrEstateName} onChange={(e) => setForm({ ...form, companyOrEstateName: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <input placeholder="Phone (25677...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}><option value="landlord">Landlord</option><option value="manager">Caretaker</option></select>
            {form.role === 'manager' && (
              <select required value={form.landlordAccount} onChange={(e) => setForm({ ...form, landlordAccount: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                <option value="">-- Landlord --</option>
                {landlords.map((l) => <option key={l.id} value={l.id}>{l.companyOrEstateName || l.fullName}</option>)}
              </select>
            )}
            <button type="submit" disabled={saving} style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Save Account'}
            </button>
          </form>
        )}

        <div style={{ backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '12px', display: 'flex', gap: '8px', borderBottom: '1px solid #e2e8f0' }}>
            <input placeholder="Search estate, name, or email..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          {loading ? (
            <div style={{ padding: '20px', color: '#64748b' }}>Loading accounts...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '20px', color: '#64748b' }}>No subscriber accounts found.</div>
          ) : (
            filtered.map((acc) => {
              const isSusp = acc.subscriptionStatus === 'suspended'
              return (
                <div key={acc.id} onClick={() => openUserProfile(acc)} style={{ padding: '13px 16px', borderTop: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#0f172a' }}>{acc.companyOrEstateName || acc.fullName}</div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{acc.fullName} • {acc.email} • <strong>{acc.role}</strong></div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }} onClick={(e) => e.stopPropagation()}>
                    <span style={{ padding: '3px 9px', borderRadius: '99px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: isSusp ? '#fee2e2' : '#dcfce7', color: isSusp ? '#991b1b' : '#166534' }}>
                      {acc.subscriptionStatus || 'active'}
                    </span>
                    <button type="button" onClick={() => openUserProfile(acc)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #2563eb', backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                      Edit Profile
                    </button>
                    <button type="button" onClick={() => toggleStatus(acc)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: isSusp ? '#f0fdf4' : '#fef2f2', color: isSusp ? '#15803d' : '#b91c1c', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                      {isSusp ? 'Activate' : 'Suspend'}
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
        {editingUser && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
            <form onSubmit={handleSaveProfile} style={{ width: '100%', maxWidth: '500px', backgroundColor: '#fff', borderRadius: '14px', padding: '22px', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>User Profile: {editingUser.companyOrEstateName || editingUser.fullName}</h3>
                <button type="button" onClick={() => setEditingUser(null)} style={{ border: 'none', background: 'none', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Full Name *</div>
                  <input required value={editingUser.fullName} onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Email *</div>
                  <input required type="email" value={editingUser.email} onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Estate / Arcade Name</div>
                  <input value={editingUser.companyOrEstateName} onChange={(e) => setEditingUser({ ...editingUser, companyOrEstateName: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Phone / WhatsApp</div>
                  <input value={editingUser.phone} onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Role</div>
                  <select value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option value="landlord">Landlord</option>
                    <option value="manager">Caretaker / Manager</option>
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Subscription Status</div>
                  <select value={editingUser.subscriptionStatus} onChange={(e) => setEditingUser({ ...editingUser, subscriptionStatus: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option value="active">Active</option>
                    <option value="trial">Trial (14 Days)</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '3px' }}>Reset Password (Leave blank to keep current)</div>
                  <input type="password" placeholder="Min 6 characters" value={editingUser.newPassword} onChange={(e) => setEditingUser({ ...editingUser, newPassword: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <a href={`mailto:${editingUser.email}`} style={{ flex: 1, textAlign: 'center', padding: '7px', borderRadius: '6px', backgroundColor: '#eff6ff', color: '#1d4ed8', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 700 }}>✉️ Email User</a>
                {editingUser.phone && (
                  <a href={`https://wa.me{String(editingUser.phone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', padding: '7px', borderRadius: '6px', backgroundColor: '#f0fdf4', color: '#15803d', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 700 }}>💬 WhatsApp User</a>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setEditingUser(null)} style={{ padding: '8px 14px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ padding: '8px 16px', borderRadius: '7px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
