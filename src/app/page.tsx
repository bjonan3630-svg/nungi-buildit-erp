'use client'

import { OtpVerificationPrompt } from '../components/OtpVerificationPrompt'
import React, { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import { ROLE_LABELS } from '../components/erpTypes'
import { ALL_MODULES } from '../components/erpOpsModules'
import { SuperAdminConsole } from '../components/SuperAdminConsole'
import { ExecutiveDashboard } from '../components/ExecutiveDashboard'
import { TenantsLedgerTab } from '../components/TenantsLedgerTab'
import { UgandaTaxTab } from '../components/TaxRevenueTab'
import { ModernModuleWorkspace } from '../components/ModernModuleWorkspace'

export default function NungiBuildITPortal() {
  const [user, setUser] = useState<any>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedPropertyId, setSelectedPropertyId] = useState('all')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [allData, setAllData] = useState<any>({ properties: [], units: [], tenants: [], payments: [], utilities: [], expenses: [], workOrders: [] })

  useEffect(() => {
    fetch('/api/users/me', { credentials: 'include' }).then((r) => r.json()).then((d) => { if (d?.user) setUser(d.user) }).finally(() => setAuthChecked(true))
  }, [])
      useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => null)
    }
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
  if (user.role !== 'admin' && !user.emailVerified) {
  return (
    <OtpVerificationPrompt
      user={user}
      onVerified={() => setUser({ ...user, emailVerified: true })}
      onLogout={handleLogout}
    />
  )
}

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
  const fProperties = allData.properties.filter((p: any) => okProp(String(p.id)))

  const mod = ALL_MODULES.find((m) => m.slug === activeTab) || null
  const canEdit = mod ? isLandlord || (user.role === 'manager' && mod.slug === 'tenants') : false
  const canDelete = Boolean(mod && isLandlord)
  const recordsMap: Record<string, any[]> = { 'rent-payments': fPayments, tenants: fLeases, units: fUnits, properties: fProperties, 'work-orders': fWorkOrders, utilities: fUtilities, expenses: fExpenses }

  function downloadPDF(doc: any) {
    const pdf = new jsPDF()
    pdf.text(`${user?.companyOrEstateName || 'Nungi-BuildIT'} - Receipt ${doc.receiptNumber || ''}`, 14, 20)
    pdf.text(`Paid: UGX ${Number(doc.amountPaidUGX || 0).toLocaleString()} | Arrears: UGX ${Number(doc.balanceDueUGX || 0).toLocaleString()}`, 14, 32)
    pdf.save(`Receipt-${doc.receiptNumber || 'NBI'}.pdf`)
  }

  return (
    <div className="erp-shell" style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>
      <style>{`@media (max-width: 768px) { .erp-shell { flex-direction: column !important; } .erp-mobile-bar { display: flex !important; } .erp-sidebar { display: ${mobileMenuOpen ? 'flex' : 'none'} !important; width: 100% !important; } }`}</style>

      <div className="erp-mobile-bar" style={{ display: 'none', backgroundColor: '#0f172a', color: '#fff', padding: '12px 16px', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 800, color: '#fbbf24' }}>NUNGI-BUILDIT ERP</span>
        <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#1e293b', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>{mobileMenuOpen ? '✕ Close' : '☰ Menu'}</button>
      </div>

      <aside className="erp-sidebar" style={{ width: '225px', backgroundColor: '#0f172a', color: '#fff', padding: '16px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0, boxSizing: 'border-box' }}>
        <div>
          <div style={{ fontWeight: 800, color: '#fbbf24', padding: '0 8px 14px 8px' }}>NUNGI-BUILDIT ERP</div>
          <button type="button" onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false) }} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'dashboard' ? '#d97706' : 'transparent', color: '#fff', fontWeight: 700, textAlign: 'left', cursor: 'pointer' }}>📊 Dashboard</button>
          <button type="button" onClick={() => { setActiveTab('tenants-ledger'); setMobileMenuOpen(false) }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'tenants-ledger' ? '#1e293b' : 'transparent', color: activeTab === 'tenants-ledger' ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>👤 Tenants (Ledger)</button>
          {ALL_MODULES.map((m) => (
            <button key={m.slug} type="button" onClick={() => { setActiveTab(m.slug); setMobileMenuOpen(false) }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === m.slug ? '#1e293b' : 'transparent', color: activeTab === m.slug ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>
              {m.icon} {m.slug === 'tenants' ? 'Leases' : m.shortLabel}
            </button>
          ))}
          <button type="button" onClick={() => { setActiveTab('ura-tax'); setMobileMenuOpen(false) }} style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'ura-tax' ? '#1e293b' : 'transparent', color: activeTab === 'ura-tax' ? '#fbbf24' : '#cbd5e1', textAlign: 'left', cursor: 'pointer', marginTop: '3px' }}>🇺🇬 Uganda Tax (URA)</button>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#94a3b8', padding: '8px' }}>
          <div>{user.fullName} ({ROLE_LABELS[user.role]})</div>
          <button type="button" onClick={handleLogout} style={{ marginTop: '6px', padding: '5px 9px', borderRadius: '6px', border: '1px solid #475569', background: 'transparent', color: '#f87171', cursor: 'pointer' }}>Logout</button>
        </div>
      </aside>

      <div style={{ flex: 1, padding: '20px', maxWidth: '1140px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ marginBottom: '16px' }}>
          <select value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, backgroundColor: '#fff' }}>
            <option value="all">🏢 All Properties ({allData.properties.length})</option>
            {allData.properties.map((p: any) => <option key={p.id} value={String(p.id)}>{p.propertyName}</option>)}
          </select>
        </div>

        {activeTab === 'dashboard' && <ExecutiveDashboard allData={allData} filteredUnits={fUnits} filteredPayments={fPayments} filteredUtilities={fUtilities} filteredExpenses={fExpenses} filteredTenants={fLeases} filteredWorkOrders={fWorkOrders} unitToPropertyMap={unitToProp} onNavigate={(t: string) => setActiveTab(t === 'tenants' ? 'tenants-ledger' : t)} />}
        {activeTab === 'tenants-ledger' && <TenantsLedgerTab leases={fLeases} payments={fPayments} units={fUnits} />}
        {activeTab === 'ura-tax' && <UgandaTaxTab payments={fPayments} expenses={fExpenses} isLandlord={isLandlord} />}
        {mod && <ModernModuleWorkspace mod={mod} records={recordsMap[mod.slug] || []} allData={allData} user={user} canEdit={canEdit} canDelete={canDelete} selectedPropertyId={selectedPropertyId} onRefresh={refreshPortfolio} onDownloadPDF={downloadPDF} />}

      </div>
    </div>
  )
}
