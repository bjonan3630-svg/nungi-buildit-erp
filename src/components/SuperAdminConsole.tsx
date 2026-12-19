'use client'

import React, { useEffect, useState } from 'react'

const ROLE_CATEGORY_LABELS: Record<string, string> = {
  landlord: 'Landlord',
  property_manager: 'Property Manager',
  manager: 'Caretaker',
}

export function SuperAdminConsole({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [form, setForm] = useState({
    companyOrEstateName: '',
    fullName: '',
    role: 'landlord',
    email: '',
    phone: '',
    password: '',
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
  const staffCount = accounts.filter((a) => a.role === 'manager' || a.role === 'property_manager').length

  const filtered = accounts.filter((a) => {
    if (a.role === 'admin') return false
    if (statusFilter !== 'all' && a.subscriptionStatus !== statusFilter) return false
    if (categoryFilter !== 'all' && a.role !== categoryFilter) return false
    if (!search.trim()) return true
    return JSON.stringify(a).toLowerCase().includes(search.toLowerCase())
  })

  function openUserProfile(acc: any) {
    const lid = typeof acc.landlordAccount === 'object' ? acc.landlordAccount?.id : acc.landlordAccount
    setEditingUser({
      id: acc.id,
      companyOrEstateName: acc.companyOrEstateName || '',
      fullName: acc.fullName || '',
      role: acc.role || 'landlord',
      email: acc.email || '',
      phone: acc.phone || '',
      landlordAccount: lid ? String(lid) : '',
      subscriptionStatus: acc.subscriptionStatus || 'active',
      newPassword: '',
    })
    setOpenMenuId(null)
    setBanner(null)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setBanner(null)
    try {
      const body: any = { ...form }
      if ((form.role === 'manager' || form.role === 'property_manager') && form.landlordAccount) {
        body.landlordAccount = Number(form.landlordAccount)
      } else {
        delete body.landlordAccount
      }
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setBanner({ type: 'err', text: data?.errors?.[0]?.message || 'Could not create subscriber.' })
      } else {
        setBanner({ type: 'ok', text: `Created account for ${form.fullName}!` })
        setShowCreate(false)
        setForm({ companyOrEstateName: '', fullName: '', role: 'landlord', email: '', phone: '', password: '', landlordAccount: '', subscriptionStatus: 'active' })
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
        companyOrEstateName: editingUser.companyOrEstateName,
        fullName: editingUser.fullName,
        role: editingUser.role,
        email: editingUser.email,
        phone: editingUser.phone,
        subscriptionStatus: editingUser.subscriptionStatus,
      }
      if ((editingUser.role === 'manager' || editingUser.role === 'property_manager') && editingUser.landlordAccount) {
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
      const data = await res.json().catch(() => ({}))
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
    setOpenMenuId(null)
    setBanner(null)
    const res = await fetch(`/api/users/${acc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ subscriptionStatus: next }),
    })
    if (res.ok) {
      setBanner({ type: 'ok', text: `${acc.companyOrEstateName || acc.fullName} is now ${next.toUpperCase()}.` })
      await loadAccounts()
    }
  }

  async function handleDeleteUser(acc: any) {
    setOpenMenuId(null)
    if (!window.confirm(`Permanently delete subscriber "${acc.companyOrEstateName || acc.fullName}"?`)) return
    const res = await fetch(`/api/users/${acc.id}`, { method: 'DELETE', credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setBanner({ type: 'ok', text: 'Subscriber record deleted.' })
      setEditingUser(null)
      await loadAccounts()
    } else {
      setBanner({ type: 'err', text: data?.errors?.[0]?.message || `Could not delete (Error ${res.status}).` })
    }
  }
  const colTemplate = '1.4fr 1.2fr 1.1fr 1.4fr 1fr 0.9fr 56px'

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

      <main style={{ flex: 1, padding: '24px', maxWidth: '1160px', margin: '0 auto', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Subscriber Accounts &amp; Licensing</h1>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Client property finances remain strictly isolated and private</div>
          </div>
          <button type="button" onClick={() => { setShowCreate(!showCreate); setBanner(null) }} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>
            + New Subscriber
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>ACTIVE LANDLORDS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a' }}>{landlords.filter((l) => l.subscriptionStatus === 'active').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>FREE TRIALS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d97706' }}>{landlords.filter((l) => l.subscriptionStatus === 'trial').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>SUSPENDED</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#dc2626' }}>{landlords.filter((l) => l.subscriptionStatus === 'suspended').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>MANAGERS &amp; CARETAKERS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>{staffCount}</div></div>
        </div>

        {banner && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: banner.type === 'ok' ? '#dcfce7' : '#fee2e2', color: banner.type === 'ok' ? '#166534' : '#991b1b', marginBottom: '14px', fontWeight: 600, fontSize: '0.86rem' }}>
            {banner.text}
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} style={{ backgroundColor: '#fff', padding: '18px', borderRadius: '12px', border: '1px solid #cbd5e1', marginBottom: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <input required placeholder="Company / Building Name *" value={form.companyOrEstateName} onChange={(e) => setForm({ ...form, companyOrEstateName: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
            <input required placeholder="Owner / Full Name *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
              <option value="landlord">Landlord</option>
              <option value="property_manager">Property Manager</option>
              <option value="manager">Caretaker</option>
            </select>
            <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
            <input placeholder="Contact / Phone (25677...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
            <input required type="password" placeholder="Temporary Password *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
            {(form.role === 'manager' || form.role === 'property_manager') && (
              <select required value={form.landlordAccount} onChange={(e) => setForm({ ...form, landlordAccount: e.target.value })} style={{ padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                <option value="">-- Assign to Landlord --</option>
                {landlords.map((l) => <option key={l.id} value={l.id}>{l.companyOrEstateName || l.fullName}</option>)}
              </select>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" disabled={saving} style={{ padding: '9px 16px', borderRadius: '7px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>{saving ? 'Saving...' : 'Save'}</button>
              <button type="button" onClick={() => setShowCreate(false)} style={{ padding: '9px 14px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        )}

        <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
          <div style={{ padding: '12px 16px', display: 'flex', gap: '10px', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            <input placeholder="Search company, owner, email, or contact..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: '200px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }} />
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}>
              <option value="all">All Categories</option>
              <option value="landlord">Landlord</option>
              <option value="property_manager">Property Manager</option>
              <option value="manager">Caretaker</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div style={{ minWidth: '780px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: colTemplate, padding: '11px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.73rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', position: 'sticky', top: 0 }}>
              <div>Company / Building</div>
              <div>Owner</div>
              <div>Category</div>
              <div>Email</div>
              <div>Contact</div>
              <div>Status</div>
              <div style={{ textAlign: 'right' }}>Action</div>
            </div>

            {loading ? (
              <div style={{ padding: '22px', color: '#64748b' }}>Loading subscriber accounts...</div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '22px', color: '#64748b' }}>No subscriber accounts found.</div>
            ) : (
              filtered.map((acc) => {
                const isSusp = acc.subscriptionStatus === 'suspended'
                const isTrial = acc.subscriptionStatus === 'trial'
                return (
                  <div key={acc.id} style={{ display: 'grid', gridTemplateColumns: colTemplate, padding: '12px 16px', borderTop: '1px solid #f1f5f9', alignItems: 'center', fontSize: '0.86rem' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{acc.companyOrEstateName || '—'}</div>
                    <div style={{ color: '#334155', fontWeight: 600 }}>{acc.fullName}</div>
                    <div style={{ color: '#475569' }}>{ROLE_CATEGORY_LABELS[acc.role] || acc.role}</div>
                    <div style={{ color: '#334155' }}>{acc.email}</div>
                    <div style={{ color: '#334155' }}>{acc.phone || '—'}</div>
                    <div>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '99px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: isSusp ? '#fee2e2' : isTrial ? '#fef3c7' : '#dcfce7', color: isSusp ? '#991b1b' : isTrial ? '#b45309' : '#166534' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isSusp ? '#dc2626' : isTrial ? '#f59e0b' : '#16a34a' }} />
                        {isSusp ? 'Suspended' : isTrial ? 'Trial' : 'Active'}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right', position: 'relative' }}>
                      <button type="button" onClick={() => setOpenMenuId(openMenuId === acc.id ? null : acc.id)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                        ⋮
                      </button>
                      {openMenuId === acc.id && (
                        <div style={{ position: 'absolute', right: 0, top: '32px', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', boxShadow: '0 8px 20px rgba(0,0,0,0.12)', zIndex: 25, minWidth: '150px', overflow: 'hidden', textAlign: 'left' }}>
                          <button type="button" onClick={() => openUserProfile(acc)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', backgroundColor: '#fff', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                            ✏️ Edit Profile
                          </button>
                          <button type="button" onClick={() => toggleStatus(acc)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', borderTop: '1px solid #f1f5f9', backgroundColor: '#fff', color: isSusp ? '#15803d' : '#b45309', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                            {isSusp ? '✅ Activate' : '⏸️ Suspend'}
                          </button>
                          <button type="button" onClick={() => handleDeleteUser(acc)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', borderTop: '1px solid #f1f5f9', backgroundColor: '#fff', color: '#dc2626', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                            🗑️ Delete Record
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {editingUser && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.55)', display: 'flex', justifyContent: 'flex-end', zIndex: 50 }}>
            <form onSubmit={handleSaveProfile} style={{ width: '100%', maxWidth: '430px', backgroundColor: '#fff', height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxSizing: 'border-box', overflowY: 'auto' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.12rem', color: '#0f172a' }}>Edit Profile: {editingUser.fullName}</h3>
                  <button type="button" onClick={() => setEditingUser(null)} style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Company / Building *</div>
                    <input required value={editingUser.companyOrEstateName} onChange={(e) => setEditingUser({ ...editingUser, companyOrEstateName: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Owner / Full Name *</div>
                    <input required value={editingUser.fullName} onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Category *</div>
                    <select value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                      <option value="landlord">Landlord</option>
                      <option value="property_manager">Property Manager</option>
                      <option value="manager">Caretaker</option>
                    </select>
                  </div>
                  {(editingUser.role === 'manager' || editingUser.role === 'property_manager') && (
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Assigned Landlord Account *</div>
                      <select required value={editingUser.landlordAccount} onChange={(e) => setEditingUser({ ...editingUser, landlordAccount: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                        <option value="">-- Select Landlord --</option>
                        {landlords.map((l) => <option key={l.id} value={String(l.id)}>{l.companyOrEstateName || l.fullName}</option>)}
                      </select>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Email *</div>
                    <input required type="email" value={editingUser.email} onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Contact / Phone</div>
                    <input value={editingUser.phone} onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Subscription Status</div>
                    <select value={editingUser.subscriptionStatus} onChange={(e) => setEditingUser({ ...editingUser, subscriptionStatus: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                      <option value="active">Active</option>
                      <option value="trial">Trial (14 Days)</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Reset Password (Optional)</div>
                    <input type="password" placeholder="Min 6 characters" value={editingUser.newPassword} onChange={(e) => setEditingUser({ ...editingUser, newPassword: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '16px', marginTop: '20px' }}>
                <button type="button" onClick={() => handleDeleteUser(editingUser)} style={{ padding: '8px 12px', borderRadius: '7px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                  Delete Record
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" onClick={() => setEditingUser(null)} style={{ padding: '9px 14px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} style={{ padding: '9px 18px', borderRadius: '7px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
