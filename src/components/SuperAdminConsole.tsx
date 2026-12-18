'use client'

import React, { useEffect, useState } from 'react'

export function SuperAdminConsole({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | number | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [msg, setMsg] = useState('')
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
    const res = await fetch('/api/users?limit=500&sort=-createdAt', { credentials: 'include' })
    const data = await res.json()
    const docs = data.docs || []
    setAccounts(docs)
    if (!selectedId && docs.length > 0) {
      const first = docs.find((d: any) => d.role !== 'admin') || docs[0]
      setSelectedId(first.id)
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
  const selected = accounts.find((a) => String(a.id) === String(selectedId)) || filtered[0] || null

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const body: any = { ...form }
    if (form.role === 'manager' && form.landlordAccount) body.landlordAccount = Number(form.landlordAccount)
    else delete body.landlordAccount
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (res.ok) {
      setMsg('Subscriber account created!')
      setShowCreate(false)
      setForm({ fullName: '', email: '', password: '', phone: '', companyOrEstateName: '', role: 'landlord', landlordAccount: '', subscriptionStatus: 'active' })
      loadAccounts()
    }
  }

  async function toggleStatus(acc: any) {
    const next = acc.subscriptionStatus === 'suspended' ? 'active' : 'suspended'
    const res = await fetch(`/api/users/${acc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ subscriptionStatus: next }),
    })
    if (res.ok) {
      setMsg(`Updated ${acc.fullName} to ${next}.`)
      loadAccounts()
    }
  }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
      <aside style={{ width: '220px', backgroundColor: '#0f172a', color: '#fff', padding: '18px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 800, color: '#fbbf24', marginBottom: '16px' }}>NUNGI-BUILDIT ADMIN</div>
          <div style={{ padding: '9px 12px', borderRadius: '8px', backgroundColor: '#1e293b', color: '#fbbf24', fontWeight: 700, fontSize: '0.86rem' }}>🏢 Subscribers</div>
          <a href="/admin/collections/users" style={{ display: 'block', padding: '9px 12px', color: '#cbd5e1', textDecoration: 'none', fontSize: '0.84rem', marginTop: '6px' }}>⚙️ User Admin →</a>
        </div>
        <button type="button" onClick={onLogout} style={{ padding: '8px', borderRadius: '7px', border: '1px solid #475569', background: 'transparent', color: '#f87171', cursor: 'pointer' }}>Sign Out ({user.fullName})</button>
      </aside>

      <main style={{ flex: 1, padding: '24px', maxWidth: '1150px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Subscriber Accounts &amp; Licensing</h1>
          <button type="button" onClick={() => setShowCreate(!showCreate)} style={{ padding: '9px 15px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ New Subscriber</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>ACTIVE LANDLORDS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a' }}>{landlords.filter((l) => l.subscriptionStatus === 'active').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>FREE TRIALS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d97706' }}>{landlords.filter((l) => l.subscriptionStatus === 'trial').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>SUSPENDED</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#dc2626' }}>{landlords.filter((l) => l.subscriptionStatus === 'suspended').length}</div></div>
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><div style={{ fontSize: '0.75rem', color: '#64748b' }}>CARETAKERS</div><div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>{managers.length}</div></div>
        </div>

        {msg && <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', marginBottom: '14px', fontWeight: 600 }}>{msg}</div>}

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
            <button type="submit" style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>Save Account</button>
          </form>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '10px', display: 'flex', gap: '8px', borderBottom: '1px solid #e2e8f0' }}>
              <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1' }}><option value="all">All</option><option value="active">Active</option><option value="trial">Trial</option><option value="suspended">Suspended</option></select>
            </div>
            {filtered.map((acc) => (
              <div key={acc.id} onClick={() => setSelectedId(acc.id)} style={{ padding: '11px 14px', borderTop: '1px solid #e2e8f0', backgroundColor: selected?.id === acc.id ? '#eff6ff' : '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{acc.companyOrEstateName || acc.fullName}</div><div style={{ fontSize: '0.76rem', color: '#64748b' }}>{acc.email} • {acc.role}</div></div>
                <button type="button" onClick={(e) => { e.stopPropagation(); toggleStatus(acc) }} style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>{acc.subscriptionStatus === 'suspended' ? 'Activate' : 'Suspend'}</button>
              </div>
            ))}
          </div>

          {selected && (
            <div style={{ backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '16px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>SUBSCRIBER PROFILE</div>
              <h3 style={{ margin: '4px 0' }}>{selected.companyOrEstateName || selected.fullName}</h3>
              <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '12px' }}>{selected.fullName} ({selected.role}) • <strong>{selected.subscriptionStatus}</strong></div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <a href={`mailto:${selected.email}`} style={{ flex: 1, textAlign: 'center', padding: '8px', borderRadius: '6px', backgroundColor: '#2563eb', color: '#fff', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 700 }}>Email</a>
                {selected.phone && <a href={`https://wa.me{String(selected.phone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', color: '#0f172a', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 700 }}>WhatsApp</a>}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
