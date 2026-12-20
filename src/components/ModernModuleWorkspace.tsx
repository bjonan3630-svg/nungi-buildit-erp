'use client'

import React, { useEffect, useState } from 'react'
import { VALUE_LABELS, type ModuleDef } from './erpTypes'

const BADGE_TONES: Record<string, { bg: string; color: string; dot: string }> = {
  occupied: { bg: '#dcfce7', color: '#166534', dot: '#16a34a' },
  active: { bg: '#dcfce7', color: '#166534', dot: '#16a34a' },
  paid: { bg: '#dcfce7', color: '#166534', dot: '#16a34a' },
  completed: { bg: '#dcfce7', color: '#166534', dot: '#16a34a' },
  vacant: { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  partial: { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  open: { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  vacated: { bg: '#fee2e2', color: '#991b1b', dot: '#dc2626' },
  arrears: { bg: '#fee2e2', color: '#991b1b', dot: '#dc2626' },
  urgent: { bg: '#fee2e2', color: '#991b1b', dot: '#dc2626' },
  in_progress: { bg: '#dbeafe', color: '#1e40af', dot: '#2563eb' },
}

export function ModernModuleWorkspace({
  mod,
  records,
  allData,
  user,
  canEdit,
  canDelete,
  selectedPropertyId,
  onRefresh,
  onDownloadPDF,
}: {
  mod: ModuleDef
  records: any[]
  allData: any
  user: any
  canEdit: boolean
  canDelete: boolean
  selectedPropertyId?: string
  onRefresh: () => void
  onDownloadPDF?: (doc: any) => void
}) {
  const [localSearch, setLocalSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | number | null>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState('')
  const defaultPeriod = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const [billPeriod, setBillPeriod] = useState(defaultPeriod)
  const [billingLoading, setBillingLoading] = useState(false)
  
  useEffect(() => {
    setStatusFilter('all')
    setLocalSearch('')
    setDrawerOpen(false)
    setOpenMenuId(null)
    setBanner('')
  }, [mod.slug])

  const formatCommas = (raw: string) => {
    const digits = String(raw || '').replace(/[^0-9]/g, '')
    return digits ? Number(digits).toLocaleString('en-US') : ''
  }

  const statuses = mod.statusField
    ? Array.from(new Set(records.map((r) => r[mod.statusField!]).filter(Boolean)))
    : []

  const filtered = records.filter((doc) => {
    if (mod.statusField && statusFilter !== 'all' && doc[mod.statusField] !== statusFilter) return false
    if (!localSearch.trim()) return true
    return JSON.stringify(doc).toLowerCase().includes(localSearch.toLowerCase())
  })

  function buildKPIs() {
    if (mod.slug === 'units') {
      const occ = records.filter((u) => u.occupancyStatus === 'occupied').length
      const vac = records.filter((u) => u.occupancyStatus === 'vacant').length
      const rate = records.length > 0 ? Math.round((occ / records.length) * 100) : 0
      const rent = records.reduce((s, u) => s + Number(u.monthlyRentUGX || 0), 0)
      return [
        { label: 'TOTAL UNITS', val: String(records.length), color: '#0f172a' },
        { label: 'OCCUPIED / VACANT', val: `${occ} / ${vac}`, color: '#16a34a' },
        { label: 'OCCUPANCY RATE', val: `${rate}%`, color: '#16a34a' },
        { label: 'EXPECTED MONTHLY RENT', val: `UGX ${Math.round(rent).toLocaleString('en-US')}`, color: '#0f172a' },
      ]
    }
    if (mod.slug === 'properties') {
      const unitCount = (allData.units || []).length
      const caretakers = new Set(records.map((p) => p.caretakerName).filter(Boolean)).size
      return [
        { label: 'TOTAL BUILDINGS', val: String(records.length), color: '#0f172a' },
        { label: 'PORTFOLIO OWNER', val: user?.companyOrEstateName || user?.fullName || '—', color: '#0f172a' },
        { label: 'TOTAL UNITS', val: String(unitCount), color: '#16a34a' },
        { label: 'ASSIGNED CARETAKERS', val: String(caretakers), color: '#d97706' },
      ]
    }
    if (mod.slug === 'rent-payments') {
      const paid = records.reduce((s, p) => s + Number(p.amountPaidUGX || 0), 0)
      const arr = records.reduce((s, p) => s + Number(p.balanceDueUGX || 0), 0)
      return [
        { label: 'RECEIPTS ISSUED', val: String(records.length), color: '#0f172a' },
        { label: 'TOTAL COLLECTED', val: `UGX ${Math.round(paid).toLocaleString('en-US')}`, color: '#16a34a' },
        { label: 'TOTAL ARREARS', val: `UGX ${Math.round(arr).toLocaleString('en-US')}`, color: '#dc2626' },
      ]
    }
    if (mod.slug === 'tenants') {
      const occ = records.filter((t) => t.leaseStatus === 'active').length
      const left = records.filter((t) => t.leaseStatus === 'vacated').length
      const dep = records.filter((t) => t.leaseStatus === 'active').reduce((s, t) => s + Number(t.securityDepositUGX || 0), 0)
      return [
        { label: 'ACTIVE OCCUPANTS', val: String(occ), color: '#16a34a' },
        { label: 'LEFT PREMISES', val: String(left), color: '#dc2626' },
        { label: 'DEPOSITS HELD IN TRUST', val: `UGX ${Math.round(dep).toLocaleString('en-US')}`, color: '#0f172a' },
      ]
    }
    const totalAmt = records.reduce((s, r) => s + Number(r.amountUGX || r.actualCostUGX || r.amountBilledUGX || 0), 0)
    return [
      { label: 'TOTAL RECORDS', val: String(records.length), color: '#0f172a' },
      { label: 'TOTAL AMOUNT', val: `UGX ${Math.round(totalAmt).toLocaleString('en-US')}`, color: '#0f172a' },
    ]
  }

  function openAdd() {
    const init: Record<string, any> = {}
    const today = new Date().toISOString().slice(0, 10)
    for (const f of mod.fields) {
      if (f.readOnlyOnCreate) init[f.name] = ''
      else if (f.type === 'date' && f.required) init[f.name] = today
      else if (f.type === 'select' && f.options?.[0]) init[f.name] = f.options[0].value
      else init[f.name] = ''
    }
    setFormValues(init)
    setEditingId(null)
    setOpenMenuId(null)
    setDrawerOpen(true)
  }

  function openEdit(doc: any) {
    const init: Record<string, any> = {}
    for (const f of mod.fields) {
      const raw = doc[f.name]
      if (f.type === 'date' && raw) init[f.name] = String(raw).slice(0, 10)
      else if (f.type === 'relation') init[f.name] = typeof raw === 'object' ? String(raw?.id || '') : String(raw || '')
      else if (f.type === 'number') init[f.name] = raw !== undefined && raw !== null ? Number(raw).toLocaleString('en-US') : ''
      else init[f.name] = raw ?? ''
    }
    setFormValues(init)
    setEditingId(doc.id)
    setOpenMenuId(null)
    setDrawerOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!canEdit) return
    setSaving(true)
    setBanner('')
    try {
      const body: Record<string, any> = {}
      for (const f of mod.fields) {
        if (f.readOnlyOnCreate && !editingId) continue
        const v = formValues[f.name]
        if (v === '' || v === undefined) continue
        if (f.type === 'number') body[f.name] = Number(String(v).replace(/,/g, '')) || 0
        else if (f.type === 'relation') body[f.name] = Number(v)
        else body[f.name] = v
      }
        const res = await fetch(editingId ? `/api/${mod.slug}/${editingId}` : `/api/${mod.slug}`, {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setBanner(editingId ? 'Updated successfully.' : 'Saved successfully.')
        setDrawerOpen(false)
        onRefresh()
      } else {
        alert(data?.errors?.[0]?.message || `Could not save (Error ${res.status}).`)
      }
      
    } finally {
      setSaving(false)
    }
  }
    async function handleAutoBillMonth() {
    if (!billPeriod.trim()) return
    if (!window.confirm(`Generate monthly rent dues for all active occupants for "${billPeriod.trim()}"?`)) return
    setBillingLoading(true)
    setBanner('')
    try {
      const res = await fetch('/api/generate-monthly-rent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          billingPeriod: billPeriod.trim(),
          billingDate: new Date().toISOString().slice(0, 10),
          propertyId: selectedPropertyId || 'all',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        alert(data?.error || 'Could not generate monthly bills.')
      } else {
        setBanner(data.message || 'Monthly rent bills generated.')
        onRefresh()
      }
    } finally {
      setBillingLoading(false)
    }
  }

  async function handleDelete(id: string | number) {
    if (!canDelete) return
    if (!window.confirm('Are you sure you want to permanently delete this record?')) return
    const res = await fetch(`/api/${mod.slug}/${id}`, { method: 'DELETE', credentials: 'include' })
    if (res.ok) {
      setBanner('Record deleted.')
      setDrawerOpen(false)
      setOpenMenuId(null)
      onRefresh()
    }
  }
  const kpis = buildKPIs()
  const gridCols = `${mod.summaryCols.map(() => 'minmax(115px, 1fr)').join(' ')} 56px`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>{mod.title}</h2>
          {!canEdit && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>View-Only Mode (Caretaker Role)</div>}
        </div>
        {canEdit && (
          <button type="button" onClick={openAdd} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
            + Add Entry
          </button>
        )}
      </div>
           {mod.slug === 'rent-payments' && canEdit && (
        <div style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '14px 16px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between', borderLeft: '4px solid #f59e0b' }}>
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fbbf24' }}>1-CLICK AUTOMATED MONTHLY BILLING</div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>Generate unpaid rent invoices for all active occupants (skips already-billed units)</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              value={billPeriod}
              onChange={(e) => setBillPeriod(e.target.value)}
              placeholder="e.g., January 2027"
              style={{ padding: '8px 11px', borderRadius: '7px', border: '1px solid #334155', backgroundColor: '#1e293b', color: '#fff', fontWeight: 600, fontSize: '0.85rem' }}
            />
            <button
              type="button"
              disabled={billingLoading}
              onClick={handleAutoBillMonth}
              style={{ padding: '9px 15px', borderRadius: '7px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              {billingLoading ? 'Generating...' : '⚡ Generate Monthly Bills'}
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '12px' }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#64748b' }}>{k.label}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: k.color, marginTop: '4px' }}>{k.val}</div>
          </div>
        ))}
      </div>

      {banner && <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 600, fontSize: '0.85rem' }}>{banner}</div>}

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
        <input placeholder={`Search ${mod.shortLabel.toLowerCase()}...`} value={localSearch} onChange={(e) => setLocalSearch(e.target.value)} style={{ flex: 1, minWidth: '190px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }} />
        {statuses.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setStatusFilter('all')} style={{ padding: '5px 11px', borderRadius: '99px', border: statusFilter === 'all' ? '1px solid #0f172a' : '1px solid #cbd5e1', backgroundColor: statusFilter === 'all' ? '#0f172a' : '#fff', color: statusFilter === 'all' ? '#fbbf24' : '#334155', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
              All ({records.length})
            </button>
            {statuses.map((st) => (
              <button key={st} type="button" onClick={() => setStatusFilter(st)} style={{ padding: '5px 11px', borderRadius: '99px', border: statusFilter === st ? '1px solid #0f172a' : '1px solid #cbd5e1', backgroundColor: statusFilter === st ? '#0f172a' : '#fff', color: statusFilter === st ? '#fbbf24' : '#334155', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                {VALUE_LABELS[st] || st}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
        <div style={{ minWidth: '640px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: gridCols, padding: '11px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.73rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', position: 'sticky', top: 0 }}>
            {mod.summaryCols.map((c) => <div key={c.key}>{c.label}</div>)}
            <div style={{ textAlign: 'right' }}>Action</div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: '24px', color: '#64748b', fontSize: '0.88rem' }}>No records found.</div>
          ) : (
            filtered.map((doc) => (
              <div key={doc.id} style={{ display: 'grid', gridTemplateColumns: gridCols, padding: '12px 16px', borderTop: '1px solid #f1f5f9', alignItems: 'center', fontSize: '0.86rem' }}>
                {mod.summaryCols.map((c) => {
                  const raw = doc[c.key]
                  if (c.isOwnerFallback) {
                    const ownerLabel = (raw && typeof raw === 'object' ? raw.companyOrEstateName || raw.fullName : null) || user?.companyOrEstateName || user?.fullName || '—'
                    return <div key={c.key} style={{ fontWeight: 600, color: '#334155' }}>{ownerLabel}</div>
                  }
                  if (c.relationKey && raw && typeof raw === 'object') {
                    return <div key={c.key} style={{ fontWeight: 600, color: '#0f172a' }}>{raw[c.relationKey] || '—'}</div>
                  }
                  if (c.isUGX && raw !== undefined && raw !== null) {
                    return <div key={c.key} style={{ fontWeight: 700, color: '#0f172a' }}>UGX {Number(raw).toLocaleString('en-US')}</div>
                  }
                  if (c.key.toLowerCase().includes('date') && raw) {
                    return <div key={c.key} style={{ color: '#475569' }}>{new Date(raw).toLocaleDateString('en-GB')}</div>
                  }
                  if (c.key === mod.statusField && raw) {
                    const tone = BADGE_TONES[raw] || { bg: '#f1f5f9', color: '#334155', dot: '#64748b' }
                    return (
                      <div key={c.key}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '99px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: tone.bg, color: tone.color }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: tone.dot }} />
                          {VALUE_LABELS[raw] || raw}
                        </span>
                      </div>
                    )
                  }
                  return <div key={c.key} style={{ fontWeight: 600, color: '#0f172a' }}>{VALUE_LABELS[raw] || raw || '—'}</div>
                })}

                <div style={{ textAlign: 'right', position: 'relative' }}>
                  {(canEdit || mod.slug === 'rent-payments') && (
                    <button type="button" onClick={() => setOpenMenuId(openMenuId === doc.id ? null : doc.id)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                      ⋮
                    </button>
                  )}
                  {openMenuId === doc.id && (
                    <div style={{ position: 'absolute', right: 0, top: '32px', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', boxShadow: '0 8px 20px rgba(0,0,0,0.12)', zIndex: 20, minWidth: '135px', overflow: 'hidden', textAlign: 'left' }}>
                      {canEdit && (
                        <button type="button" onClick={() => openEdit(doc)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', backgroundColor: '#fff', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                          ✏️ Edit
                        </button>
                      )}
                      {mod.slug === 'rent-payments' && onDownloadPDF && (
                        <button type="button" onClick={() => { onDownloadPDF(doc); setOpenMenuId(null) }} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', borderTop: '1px solid #f1f5f9', backgroundColor: '#fff', color: '#15803d', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                          📄 PDF Receipt
                        </button>
                      )}
                      {canDelete && (
                        <button type="button" onClick={() => handleDelete(doc.id)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', borderTop: '1px solid #f1f5f9', backgroundColor: '#fff', color: '#dc2626', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {drawerOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 50 }}>
          <form onSubmit={handleSave} style={{ width: '100%', maxWidth: '430px', backgroundColor: '#fff', height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxSizing: 'border-box', overflowY: 'auto' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1.12rem', color: '#0f172a' }}>{editingId ? `Edit ${mod.shortLabel}` : `New ${mod.shortLabel}`}</h3>
                <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
                {mod.fields.map((f) => (
                  <div key={f.name}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>{f.label} {f.required ? '*' : ''}</div>
                    {f.readOnlyOnCreate && !editingId ? (
                      <input disabled value={f.placeholder || 'Auto-generated'} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px dashed #94a3b8', backgroundColor: '#f8fafc', boxSizing: 'border-box' }} />
                    ) : f.type === 'select' ? (
                      <select required={f.required} value={formValues[f.name] ?? ''} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : f.type === 'relation' ? (
                      <select required={f.required} value={formValues[f.name] ?? ''} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                        <option value="">-- Select --</option>
                        {(f.relationTo === 'properties' ? allData.properties : f.relationTo === 'units' ? allData.units : allData.tenants).map((r: any) => (
                          <option key={r.id} value={String(r.id)}>{r[f.relationLabelKey || 'id']}</option>
                        ))}
                      </select>
                    ) : f.type === 'number' ? (
                      <input required={f.required} inputMode="numeric" placeholder={f.placeholder} value={formValues[f.name] ?? ''} onChange={(e) => setFormValues({ ...formValues, [f.name]: formatCommas(e.target.value) })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', fontWeight: 700, boxSizing: 'border-box' }} />
                    ) : (
                      <input type={f.type === 'textarea' ? 'text' : f.type} required={f.required} placeholder={f.placeholder} value={formValues[f.name] ?? ''} onChange={(e) => setFormValues({ ...formValues, [f.name]: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '16px', marginTop: '20px' }}>
              <div>
                {editingId && canDelete && (
                  <button type="button" onClick={() => handleDelete(editingId)} style={{ padding: '8px 12px', borderRadius: '7px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                    Delete Record
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setDrawerOpen(false)} style={{ padding: '9px 14px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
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
    </div>
  )
}
