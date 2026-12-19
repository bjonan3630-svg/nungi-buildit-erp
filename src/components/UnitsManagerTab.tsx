'use client'

import React, { useState } from 'react'

const UNIT_TYPE_LABELS: Record<string, string> = {
  arcade_shop: 'Arcade Shop',
  standalone: 'Standalone',
  store: 'Store / Warehouse',
  '1br_apt': '1-Bedroom Apartment',
  '2br_apt': '2-Bedroom Apartment',
  '3br_apt': '3-Bedroom Apartment',
  studio: 'Studio',
  office: 'Office Suite',
}

const STATUS_STYLES: Record<string, { label: string; bg: string; color: string; dot: string }> = {
  occupied: { label: 'Occupied', bg: '#dcfce7', color: '#166534', dot: '#16a34a' },
  vacant: { label: 'Vacant', bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  maintenance: { label: 'Maintenance', bg: '#f1f5f9', color: '#475569', dot: '#64748b' },
}

export function UnitsManagerTab({
  units,
  properties,
  canEdit,
  canDelete,
  onRefresh,
}: {
  units: any[]
  properties: any[]
  canEdit: boolean
  canDelete: boolean
  onRefresh: () => void
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | number | null>(null)
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState('')
  const [form, setForm] = useState({
    unitCode: '',
    property: '',
    unitType: 'arcade_shop',
    monthlyRentDisplay: '',
    yakaMeterNumber: '',
    occupancyStatus: 'vacant',
  })

  const getId = (v: any) => (v && typeof v === 'object' ? String(v.id) : v ? String(v) : '')
  const formatWithCommas = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '')
    return digits ? Number(digits).toLocaleString('en-US') : ''
  }

  const totalUnits = units.length
  const occupiedCount = units.filter((u) => u.occupancyStatus === 'occupied').length
  const vacantCount = units.filter((u) => u.occupancyStatus === 'vacant').length
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedCount / totalUnits) * 100) : 0
  const expectedMonthlyRent = units.reduce((s, u) => s + Number(u.monthlyRentUGX || 0), 0)

  const filtered = units.filter((u) => {
    if (statusFilter !== 'all' && u.occupancyStatus !== statusFilter) return false
    if (buildingFilter !== 'all' && getId(u.property) !== buildingFilter) return false
    if (typeFilter !== 'all' && u.unitType !== typeFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      String(u.unitCode || '').toLowerCase().includes(q) ||
      String(u.yakaMeterNumber || '').toLowerCase().includes(q)
    )
  })

  function openAddDrawer() {
    setEditingId(null)
    setForm({
      unitCode: '',
      property: properties[0]?.id ? String(properties[0].id) : '',
      unitType: 'arcade_shop',
      monthlyRentDisplay: '',
      yakaMeterNumber: '',
      occupancyStatus: 'vacant',
    })
    setOpenMenuId(null)
    setDrawerOpen(true)
  }

  function openEditDrawer(u: any) {
    setEditingId(u.id)
    setForm({
      unitCode: u.unitCode || '',
      property: getId(u.property),
      unitType: u.unitType || 'arcade_shop',
      monthlyRentDisplay: u.monthlyRentUGX ? Number(u.monthlyRentUGX).toLocaleString('en-US') : '',
      yakaMeterNumber: u.yakaMeterNumber || '',
      occupancyStatus: u.occupancyStatus || 'vacant',
    })
    setOpenMenuId(null)
    setDrawerOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!canEdit) return
    setSaving(true)
    setBanner('')
    try {
      const numericRent = Number(form.monthlyRentDisplay.replace(/,/g, '')) || 0
      const payload = {
        unitCode: form.unitCode,
        property: Number(form.property),
        unitType: form.unitType,
        monthlyRentUGX: numericRent,
        yakaMeterNumber: form.yakaMeterNumber,
        occupancyStatus: form.occupancyStatus,
      }
      const res = await fetch(editingId ? `/api/units/${editingId}` : '/api/units', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        setBanner(editingId ? 'Unit updated successfully.' : 'New unit added.')
        setDrawerOpen(false)
        onRefresh()
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string | number) {
    if (!canDelete) return
    if (!window.confirm('Delete this unit permanently?')) return
    const res = await fetch(`/api/units/${id}`, { method: 'DELETE', credentials: 'include' })
    if (res.ok) {
      setBanner('Unit deleted.')
      setDrawerOpen(false)
      setOpenMenuId(null)
      onRefresh()
    }
  }
  const pillStyle = (active: boolean) => ({
    padding: '6px 12px',
    borderRadius: '99px',
    border: active ? '1px solid #0f172a' : '1px solid #cbd5e1',
    backgroundColor: active ? '#0f172a' : '#fff',
    color: active ? '#fbbf24' : '#334155',
    fontSize: '0.78rem',
    fontWeight: 700,
    cursor: 'pointer',
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Shops &amp; Apartment Units</h2>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Manage occupancy, monthly rates, and Yaka meters across your portfolio</div>
        </div>
        {canEdit && (
          <button type="button" onClick={openAddDrawer} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
            + Add Entry
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '15px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>TOTAL UNITS</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{totalUnits}</div>
        </div>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '15px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>OCCUPIED VS. VACANT</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '4px' }}>
            <span style={{ color: '#16a34a' }}>{occupiedCount}</span> <span style={{ color: '#94a3b8', fontSize: '1rem' }}>/</span> <span style={{ color: '#d97706' }}>{vacantCount}</span>
          </div>
        </div>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '15px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>OCCUPANCY RATE</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{occupancyRate}%</div>
        </div>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '15px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>EXPECTED MONTHLY RENT</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '6px' }}>UGX {Math.round(expectedMonthlyRent).toLocaleString('en-US')}</div>
        </div>
      </div>

      {banner && <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 600, fontSize: '0.85rem' }}>{banner}</div>}

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input placeholder="Search Unit # or Yaka #..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: '200px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
          <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}>
            <option value="all">All Buildings</option>
            {properties.map((p) => <option key={p.id} value={String(p.id)}>{p.propertyName}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}>
            <option value="all">All Unit Types</option>
            {Object.entries(UNIT_TYPE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['all', 'vacant', 'occupied', 'maintenance'] as const).map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)} style={pillStyle(statusFilter === st)}>
              {st === 'all' ? `All (${totalUnits})` : st === 'vacant' ? `Vacant (${vacantCount})` : st === 'occupied' ? `Occupied (${occupiedCount})` : 'Maintenance'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
        <div style={{ minWidth: '640px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr 1.3fr 1.1fr 1fr 60px', padding: '11px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', position: 'sticky', top: 0 }}>
            <div>Unit #</div>
            <div>Building</div>
            <div>Type</div>
            <div>Monthly Rent</div>
            <div>Status</div>
            <div style={{ textAlign: 'right' }}>Action</div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: '24px', color: '#64748b', fontSize: '0.88rem' }}>No units match your active filters.</div>
          ) : (
            filtered.map((u) => {
              const st = STATUS_STYLES[u.occupancyStatus] || STATUS_STYLES.vacant
              const propName = typeof u.property === 'object' ? u.property?.propertyName : properties.find((p) => String(p.id) === String(u.property))?.propertyName || '—'
              return (
                <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr 1.3fr 1.1fr 1fr 60px', padding: '12px 16px', borderTop: '1px solid #f1f5f9', alignItems: 'center', fontSize: '0.88rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{u.unitCode}</div>
                    {u.yakaMeterNumber && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Yaka: {u.yakaMeterNumber}</div>}
                  </div>
                  <div style={{ color: '#334155', fontWeight: 500 }}>{propName}</div>
                  <div style={{ color: '#475569' }}>{UNIT_TYPE_LABELS[u.unitType] || u.unitType}</div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>UGX {Number(u.monthlyRentUGX || 0).toLocaleString('en-US')}</div>
                  <div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700, backgroundColor: st.bg, color: st.color }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: st.dot }} />
                      {st.label}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', position: 'relative' }}>
                    {canEdit && (
                      <button type="button" onClick={() => setOpenMenuId(openMenuId === u.id ? null : u.id)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                        ⋮
                      </button>
                    )}
                    {openMenuId === u.id && (
                      <div style={{ position: 'absolute', right: 0, top: '32px', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', boxShadow: '0 8px 20px rgba(0,0,0,0.12)', zIndex: 20, minWidth: '130px', overflow: 'hidden', textAlign: 'left' }}>
                        <button type="button" onClick={() => openEditDrawer(u)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', backgroundColor: '#fff', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                          ✏️ Edit Unit
                        </button>
                        {canDelete && (
                          <button type="button" onClick={() => handleDelete(u.id)} style={{ display: 'block', width: '100%', padding: '9px 12px', border: 'none', borderTop: '1px solid #f1f5f9', backgroundColor: '#fff', color: '#dc2626', fontSize: '0.82rem', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                            🗑️ Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {drawerOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 50 }}>
          <form onSubmit={handleSave} style={{ width: '100%', maxWidth: '420px', backgroundColor: '#fff', height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxSizing: 'border-box', overflowY: 'auto' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a' }}>{editingId ? `Edit Unit ${form.unitCode}` : 'Add New Unit / Shop'}</h3>
                <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Unit # *</div>
                  <input required placeholder="e.g., Shop B-04 or Apt 2A" value={form.unitCode} onChange={(e) => setForm({ ...form, unitCode: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Building / Property *</div>
                  <select required value={form.property} onChange={(e) => setForm({ ...form, property: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option value="">-- Select Building --</option>
                    {properties.map((p) => <option key={p.id} value={String(p.id)}>{p.propertyName}</option>)}
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Unit Type *</div>
                  <select required value={form.unitType} onChange={(e) => setForm({ ...form, unitType: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    {Object.entries(UNIT_TYPE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Monthly Rent (UGX) *</div>
                  <input required inputMode="numeric" placeholder="e.g., 1,500,000" value={form.monthlyRentDisplay} onChange={(e) => setForm({ ...form, monthlyRentDisplay: formatWithCommas(e.target.value) })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', fontWeight: 700, boxSizing: 'border-box' }} />
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Yaka Meter # (Optional)</div>
                  <input placeholder="e.g., 0421-8890-123" value={form.yakaMeterNumber} onChange={(e) => setForm({ ...form, yakaMeterNumber: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Occupancy Status</div>
                  <select value={form.occupancyStatus} onChange={(e) => setForm({ ...form, occupancyStatus: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option value="vacant">Vacant</option>
                    <option value="occupied">Occupied</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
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
