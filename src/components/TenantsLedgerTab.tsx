'use client'

import React from 'react'

export function TenantsLedgerTab({
  leases,
  payments,
  units,
}: {
  leases: any[]
  payments: any[]
  units: any[]
}) {
  const getId = (v: any) => (v && typeof v === 'object' ? String(v.id) : v ? String(v) : '')

  const rows = leases.map((lease) => {
    const lid = String(lease.id)
    const unitId = getId(lease.unit)
    const unitObj = typeof lease.unit === 'object' ? lease.unit : units.find((u) => String(u.id) === unitId)
    const unitRentRate = Number(unitObj?.monthlyRentUGX || 0)

    const tenantPayments = payments.filter((p) => getId(p.tenant) === lid)
    const totalBilled = tenantPayments.reduce((s, p) => s + Number(p.rentExpectedUGX || 0), 0)
    const totalPaid = tenantPayments.reduce((s, p) => s + Number(p.amountPaidUGX || 0), 0)
    const totalArrears = tenantPayments.reduce((s, p) => s + Number(p.balanceDueUGX || 0), 0)

    const rentAmount = totalBilled > 0 ? totalBilled : unitRentRate
    const balance = Math.max(0, rentAmount - totalPaid)
    const isOccupant = lease.leaseStatus === 'active'

    return {
      id: lid,
      clientName: lease.tenantName,
      unitCode: unitObj?.unitCode || '—',
      statusLabel: isOccupant ? 'Occupant' : 'Left Premises',
      isOccupant,
      rentAmount,
      paid: totalPaid,
      balance,
      arrears: totalArrears,
    }
  })

  return (
    <div>
      <div style={{ marginBottom: '14px' }}>
        <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Tenants Ledger (Auto-Generated)</h2>
        <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
          Automatically calculated from Leases and Rent &amp; Receipts • Update occupancy in the <strong>Leases</strong> tab
        </div>
      </div>

      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {rows.length === 0 ? (
          <div style={{ padding: '22px', color: '#64748b' }}>No tenants found. Create a lease in the Leases tab to populate this ledger.</div>
        ) : (
          rows.map((r, i) => (
            <div key={r.id} style={{ padding: '14px 16px', borderTop: i === 0 ? 'none' : '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>CLIENT NAME</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>{r.clientName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>UNIT</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{r.unitCode}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>STATUS</div>
                <span style={{ display: 'inline-block', marginTop: '2px', padding: '3px 9px', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700, backgroundColor: r.isOccupant ? '#dcfce7' : '#fee2e2', color: r.isOccupant ? '#166534' : '#991b1b' }}>
                  {r.statusLabel}
                </span>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>RENT AMOUNT</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>UGX {r.rentAmount.toLocaleString('en-US')}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>PAID</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#16a34a' }}>UGX {r.paid.toLocaleString('en-US')}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>BALANCE</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>UGX {r.balance.toLocaleString('en-US')}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>ARREARS</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: r.arrears > 0 ? '#dc2626' : '#475569' }}>
                  UGX {r.arrears.toLocaleString('en-US')}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
