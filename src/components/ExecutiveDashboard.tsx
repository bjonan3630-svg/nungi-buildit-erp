'use client'

import React from 'react'

export function ExecutiveDashboard({
  allData,
  filteredUnits,
  filteredPayments,
  filteredUtilities,
  filteredExpenses,
  filteredTenants,
  filteredWorkOrders,
  unitToPropertyMap,
  onNavigate,
}: any) {
  const getId = (val: any) => (val && typeof val === 'object' ? String(val.id) : val ? String(val) : '')
  const occupiedUnits = filteredUnits.filter((u: any) => u.occupancyStatus === 'occupied').length
  const vacantUnits = filteredUnits.filter((u: any) => u.occupancyStatus === 'vacant').length
  const totalUnits = filteredUnits.length
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0

  const totalCollected = filteredPayments.reduce((s: number, p: any) => s + Number(p.amountPaidUGX || 0), 0)
  const rentArrears = filteredPayments.reduce((s: number, p: any) => s + Number(p.balanceDueUGX || 0), 0)
  const utilityArrears = filteredUtilities.reduce((s: number, u: any) => s + Number(u.utilityArrearsUGX || 0), 0)
  const totalExpenses = filteredExpenses.reduce((s: number, e: any) => s + Number(e.amountUGX || 0), 0)

  let depositsHeld = 0
  let recoveredMaintenance = 0
  for (const t of filteredTenants) {
    const dep = Number(t.securityDepositUGX || 0)
    const ded = Number(t.damageDeductionsUGX || 0)
    if (t.leaseStatus === 'active') depositsHeld += dep
    else recoveredMaintenance += Math.min(dep, ded)
  }

  const netIncome = totalCollected + recoveredMaintenance - totalExpenses
  const openTickets = filteredWorkOrders.filter((w: any) => w.status === 'open').length
  const urgentTickets = filteredWorkOrders.filter((w: any) => w.priority === 'urgent' && w.status !== 'completed').length

  const radius = 38
  const circumference = 2 * Math.PI * radius
  const occupiedDash = totalUnits > 0 ? (occupiedUnits / totalUnits) * circumference : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div onClick={() => onNavigate('rent-payments')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>01 • RENT COLLECTED</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4ade80', marginTop: '8px' }}>UGX {Math.round(totalCollected).toLocaleString('en-US')}</div>
        </div>
        <div onClick={() => onNavigate('expenses')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>02 • NET INCOME (NOI)</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fbbf24', marginTop: '8px' }}>UGX {Math.round(netIncome).toLocaleString('en-US')}</div>
        </div>
        <div onClick={() => onNavigate('rent-payments')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>03 • TOTAL ARREARS</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f87171', marginTop: '8px' }}>UGX {Math.round(rentArrears + utilityArrears).toLocaleString('en-US')}</div>
        </div>
        <div onClick={() => onNavigate('tenants')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>04 • TRUST DEPOSITS</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', marginTop: '8px' }}>UGX {Math.round(depositsHeld).toLocaleString('en-US')}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <div style={{ fontWeight: 800, marginBottom: '10px' }}>Unit Occupancy ({occupancyRate}%)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <svg width="90" height="90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="12" />
              <circle cx="50" cy="50" r={radius} fill="none" stroke="#16a34a" strokeWidth="12" strokeDasharray={`${occupiedDash} ${circumference}`} transform="rotate(-90 50 50)" />
              <text x="50" y="55" textAnchor="middle" fontSize="16" fontWeight="800">{occupancyRate}%</text>
            </svg>
            <div style={{ fontSize: '0.84rem' }}>
              <div>Occupied: <strong>{occupiedUnits}</strong></div>
              <div>Vacant: <strong>{vacantUnits}</strong></div>
              <div>Total Units: <strong>{totalUnits}</strong></div>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <strong style={{ fontSize: '0.95rem' }}>Work Orders &amp; Repairs</strong>
            <button type="button" onClick={() => onNavigate('work-orders')} style={{ border: 'none', background: 'none', color: '#d97706', fontWeight: 700, cursor: 'pointer' }}>Open →</button>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: '#fef2f2' }}>
              <div style={{ fontWeight: 800, color: '#dc2626' }}>{urgentTickets}</div>
              <div style={{ fontSize: '0.75rem' }}>Urgent</div>
            </div>
            <div style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: '#fffbeb' }}>
              <div style={{ fontWeight: 800, color: '#d97706' }}>{openTickets}</div>
              <div style={{ fontSize: '0.75rem' }}>Open</div>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <div style={{ fontWeight: 800, marginBottom: '10px' }}>Collections by Property</div>
          {(allData.properties || []).slice(0, 4).map((prop: any) => {
            const pid = String(prop.id)
            const col = allData.payments
              .filter((p: any) => unitToPropertyMap[getId(p.unit)] === pid)
              .reduce((s: number, p: any) => s + Number(p.amountPaidUGX || 0), 0)
            return (
              <div key={pid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span>{prop.propertyName}</span>
                <strong>UGX {Math.round(col).toLocaleString('en-US')}</strong>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
