'use client'

import React, { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import { ROLE_LABELS } from '../components/erpTypes'
import { ALL_MODULES } from '../components/erpOpsModules'
import { SuperAdminConsole } from '../components/SuperAdminConsole'
import { ExecutiveDashboard } from '../components/ExecutiveDashboard'
import { TenantsLedgerTab } from '../components/TenantsLedgerTab'
import { UgandaTaxTab } from '../components/TaxRevenueTab'
import { UnitsManagerTab } from '../components/UnitsManagerTab'

export default function NungiBuildITPortal() {
  const [user, setUser] = useState<any>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedPropertyId, setSelectedPropertyId] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [allData, setAllData] = useState<any>({ properties: [], units: [], tenants: [], payments: [], utilities: [], expenses: [], workOrders: [] })
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<any>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [feedback, setFeedback] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    fetch('/api/users/me', { credentials: 'include' }).then((r) => r.json()).then((d) => { if (d?.user) setUser(d.user) }).finally(() => setAuthChecked(true))
  }, [])

  async function refreshPortfolio() {
    if (!user || user.role === 'admin') return
    const endpoints = ['properties', 'units', 'tenants', 'rent-payments', 'utilities', 'expenses', 'work-orders']
    const res = await Promise.all(endpoints.map((ep) => fetch(`/api/${ep}?limit=500&sort=-createdAt`, { credentials: 'include' }).then((r) => r.json())))
    setAllData({
      properties: res[0].docs || [],
      units: res[1].docs || [],
      tenants: res[2].docs || [],
      payments: res[3].docs || [],
      utilities: res[4].docs || [],
      expenses: res[5].docs || [],
      workOrders: res[6].docs || [],
    })
  }

  useEffect(() => {
    if (user && user.role !== 'admin') refreshPortfolio()
  }, [user])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ email, password }) })
    const data = await res.json()
    if (!res.ok || !data?.user) setAuthError(data?.errors?.[0]?.message || 'Invalid credentials')
    else setUser(data.user)
  }

  async function handleLogout() {
    await fetch('/api/users/logout', { method: 'POST', credentials: 'include' })
    setUser(null)
  }

  if (!authChecked) return <div style={{ padding: '40px' }}>Loading...</div>
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
      <style>{`
      @media (max-width: 768px) {
    .erp-shell { flex-direction: column !important; }
    .erp-mobile-bar { display: flex !important; }
    .erp-sidebar {
      display: ${mobileMenuOpen ? 'flex' : 'none'} !important;
      width: 100% !important;
    }
  }
       `}</style>  
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: '380px', backgroundColor: '#1e293b', color: '#fff', padding: '26px', borderRadius: '12px' }}>
          <h2 style={{ margin: '0 0 14px 0', color: '#fbbf24' }}>Nungi-BuildIT ERP</h2>
          {authError && <div style={{ color: '#fca5a5', marginBottom: '10px', fontSize: '0.85rem' }}>{authError}</div>}
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '7px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', marginBottom: '10px', boxSizing: 'border-box' }} />
          <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '7px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', marginBottom: '14px', boxSizing: 'border-box' }} />
          <button type="submit" style={{ width: '100%', padding: '11px', borderRadius: '7px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Sign In</button>
        </form>
      </div>
    )
  }
  if (user.role === 'admin') return <SuperAdminConsole user={user} onLogout={handleLogout} />

  const isLandlord = user.role === 'landlord'
  const getId = (v: any) => (v && typeof v === 'object' ? String(v.id) : v ? String(v) : '')
  const unitToProp: Record<string, string> = {}
  for (const u of allData.units) unitToProp[String(u.id)] = getId(u.property)
  const okProp = (pid: string) => selectedPropertyId === 'all' || pid === selectedPropertyId

  const fUnits = allData.units.filter((u: any) => okProp(getId(u.property)))
  const fLeases = allData.tenants.filter((t: any) => okProp(unitToProp[getId(t.unit)] || ''))
  const fPayments = allData.payments.filter((p: any) => okProp(unitToProp[getId(p.unit)] || ''))
  const fUtilities = allData.utilities.filter((u: any) => okProp(unitToProp[getId(u.unit)] || ''))
  const fExpenses = allData.expenses.filter((e: any) => okProp(getId(e.property)))
  const fWorkOrders = allData.workOrders.filter((w: any) => okProp(getId(w.property)))

  const mod = ALL_MODULES.find((m) => m.slug === activeTab) || null
  const canCreateOrEdit = mod ? isLandlord || (user.role === 'manager' && mod.slug === 'tenants') : false
  const canDelete = Boolean(mod && isLandlord)

  const recordsMap: Record<string, any[]> = { 'rent-payments': fPayments, tenants: fLeases, units: fUnits, properties: allData.properties, 'work-orders': fWorkOrders, utilities: fUtilities, expenses: fExpenses }
  const activeRecords = (mod ? recordsMap[mod.slug] || [] : []).filter((d) => !searchQuery || JSON.stringify(d).toLowerCase().includes(searchQuery.toLowerCase()))
  function downloadPDF(doc: any) {
    const pdf = new jsPDF()
    pdf.text(`${user?.companyOrEstateName || 'Nungi-BuildIT'} - Receipt ${doc.receiptNumber || ''}`, 14, 20)
    pdf.text(`Paid: UGX ${Number(doc.amountPaidUGX || 0).toLocaleString()} | Arrears: UGX ${Number(doc.balanceDueUGX || 0).toLocaleString()}`, 14, 32)
    pdf.save(`Receipt-${doc.receiptNumber || 'NBI'}.pdf`)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!mod || !canCreateOrEdit) return
    const body: any = {}
    for (const f of mod.fields) {
      if (f.readOnlyOnCreate && !editingId) continue
      const v = formValues[f.name]
      if (v !== '' && v !== undefined) body[f.name] = f.type === 'number' || f.type === 'relation' ? Number(typeof v === 'object' ? v.id : v) : v
    }
    const res = await fetch(editingId ? `/api/${mod.slug}/${editingId}` : `/api/${mod.slug}`, {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (res.ok) {
      setFeedback('Saved successfully.')
      setShowForm(false)
      setEditingId(null)
      refreshPortfolio()
    }
  }
  async function handleDelete(id: number | string) {
    if (!mod || !canDelete) return
    if (!window.confirm('Are you sure you want to permanently delete this record?')) return
    const res = await fetch(`/api/${mod.slug}/${id}`, { method: 'DELETE', credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setFeedback('Record deleted.')
      setShowForm(false)
      setEditingId(null)
      refreshPortfolio()
    } else {
      alert(data?.errors?.[0]?.message || `Could not delete record (Error ${res.status}).`)
    }
  }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>
      <aside style={{ width: '225px', backgroundColor: '#0f172a', color: '#fff', padding: '16px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <div style={{ fontWeight: 800, color: '#fbbf24', padding: '0 8px 14px 8px' }}>NUNGI-BUILDIT ERP</div>
          <button type="button" onClick={() => { setActiveTab('dashboard'); setShowForm(false) }} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'dashboard' ? '#d97706' : 'transparent', color: '#fff', fontWeight: 700, textAlign: 'left', cursor: 'pointer' }}>📊 Dashboard</button>
          <button type="button" onClick={() => { setActiveTab('tenants-ledger'); setShowForm(false) }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'tenants-ledger' ? '#1e293b' : 'transparent', color: activeTab === 'tenants-ledger' ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>👤 Tenants (Ledger)</button>
          {ALL_MODULES.map((m) => (
            <button key={m.slug} type="button" onClick={() => { setActiveTab(m.slug); setShowForm(false); setFeedback('') }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === m.slug ? '#1e293b' : 'transparent', color: activeTab === m.slug ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>
              {m.icon} {m.slug === 'tenants' ? 'Leases' : m.shortLabel}
            </button>
          ))}
          <button type="button" onClick={() => { setActiveTab('ura-tax'); setShowForm(false) }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'ura-tax' ? '#1e293b' : 'transparent', color: activeTab === 'ura-tax' ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>🇺🇬 Uganda Tax (URA)</button>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#94a3b8', padding: '8px' }}>
          <div>{user.fullName} ({ROLE_LABELS[user.role]})</div>
          <button type="button" onClick={handleLogout} style={{ marginTop: '6px', padding: '5px 9px', borderRadius: '6px', border: '1px solid #475569', background: 'transparent', color: '#f87171', cursor: 'pointer' }}>Logout</button>
        </div>
      </aside>

      <div style={{ flex: 1, padding: '20px', maxWidth: '1120px', margin: '0 auto' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <select value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)} style={{ padding: '8px', borderRadius: '7px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
            <option value="all">🏢 All Properties</option>
            {allData.properties.map((p: any) => <option key={p.id} value={String(p.id)}>{p.propertyName}</option>)}
          </select>
          <input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ padding: '8px', borderRadius: '7px', border: '1px solid #cbd5e1' }} />
        </div>
        {activeTab === 'dashboard' && <ExecutiveDashboard allData={allData} filteredUnits={fUnits} filteredPayments={fPayments} filteredUtilities={fUtilities} filteredExpenses={fExpenses} filteredTenants={fLeases} filteredWorkOrders={fWorkOrders} unitToPropertyMap={unitToProp} onNavigate={(t: string) => setActiveTab(t === 'tenants' ? 'tenants-ledger' : t)} />}
        {activeTab === 'tenants-ledger' && <TenantsLedgerTab leases={fLeases} payments={fPayments} units={fUnits} />}
        {activeTab === 'ura-tax' && <UgandaTaxTab payments={fPayments} expenses={fExpenses} isLandlord={isLandlord} />}
        {activeTab === 'units' && <UnitsManagerTab units={fUnits} properties={allData.properties} canEdit={isLandlord} canDelete={isLandlord} onRefresh={refreshPortfolio} />}

        {mod && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h2 style={{ margin: 0 }}>{mod.slug === 'tenants' ? 'Leases & Occupancy Agreements' : mod.title}</h2>
                {!canCreateOrEdit && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>View-Only Mode (Caretaker Role)</div>}
              </div>
              {canCreateOrEdit && (
                <button type="button" onClick={() => { setFormValues({}); setEditingId(null); setShowForm(!showForm) }} style={{ padding: '8px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ Add Entry</button>
              )}
            </div>
            {feedback && <div style={{ padding: '10px', backgroundColor: '#dcfce7', color: '#166534', borderRadius: '7px', marginBottom: '12px' }}>{feedback}</div>}
            {showForm && canCreateOrEdit && (
              <form onSubmit={handleSave} style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '10px', border: '1px solid #cbd5e1', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                {mod.fields.map((f) => (
                  <div key={f.name}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>{f.label}</div>
                    {f.readOnlyOnCreate && !editingId ? <input disabled value={f.placeholder || 'Auto'} style={{ width: '100%', padding: '7px' }} /> : f.type === 'select' ? (
                      <select required={f.required} value={formValues[f.name] ?? ''} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '7px' }}>
                        <option value="">-- Select --</option>
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : f.type === 'relation' ? (
                      <select required={f.required} value={typeof formValues[f.name] === 'object' ? formValues[f.name]?.id : (formValues[f.name] ?? '')} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '7px' }}>
                        <option value="">-- Select --</option>
                        {(f.relationTo === 'properties' ? allData.properties : f.relationTo === 'units' ? allData.units : allData.tenants).map((r: any) => <option key={r.id} value={r.id}>{r[f.relationLabelKey || 'id']}</option>)}
                      </select>
                    ) : (
                      <input type={f.type} required={f.required} value={f.type === 'date' && formValues[f.name] ? String(formValues[f.name]).slice(0, 10) : (formValues[f.name] ?? '')} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '7px' }} />
                    )}
                  </div>
                ))}
                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', marginTop: '6px' }}>
                  <button type="submit" style={{ padding: '9px 16px', borderRadius: '7px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>Save</button>
                  {editingId && canDelete && (
                    <button type="button" onClick={() => handleDelete(editingId)} style={{ padding: '9px 14px', borderRadius: '7px', border: '1px solid #dc2626', backgroundColor: '#fef2f2', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>
                      Delete {mod.slug === 'tenants' ? 'Tenant & Lease' : 'Record'}
                    </button>
                  )}
                </div>
              </form>
            )}
            <div style={{ backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              {activeRecords.map((doc: any, i: number) => (
                <div key={doc.id} style={{ padding: '12px 14px', borderTop: i === 0 ? 'none' : '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                    {mod.summaryCols.map((c) => {
                      let v = doc[c.key]
                      if (c.relationKey && v && typeof v === 'object') v = v[c.relationKey]
                      else if (c.isUGX && v !== undefined) v = `UGX ${Number(v).toLocaleString()}`
                      return <div key={c.key}><div style={{ fontSize: '0.68rem', color: '#64748b' }}>{c.label}</div><div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{v ?? '—'}</div></div>
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {canCreateOrEdit && <button type="button" onClick={() => { setFormValues(doc); setEditingId(doc.id); setShowForm(true) }} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #2563eb', color: '#1d4ed8', cursor: 'pointer' }}>Edit</button>}
                    {canDelete && <button type="button" onClick={() => handleDelete(doc.id)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #dc2626', color: '#dc2626', cursor: 'pointer' }}>Delete</button>}
                    {mod.slug === 'rent-payments' && <button type="button" onClick={() => downloadPDF(doc)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #16a34a', color: '#15803d', cursor: 'pointer' }}>PDF</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
