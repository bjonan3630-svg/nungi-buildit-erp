'use client'

import React, { useState } from 'react'

export function TaxRevenueTab({
  payments,
  expenses,
  isLandlord,
}: {
  payments: any[]
  expenses: any[]
  isLandlord: boolean
}) {
  const [taxpayerType, setTaxpayerType] = useState<'individual' | 'company'>('individual')
  const [taxYear, setTaxYear] = useState<string>(String(new Date().getFullYear()))

  const yearPayments = payments.filter((p) => !p.paymentDate || String(p.paymentDate).startsWith(taxYear))
  const yearExpenses = expenses.filter((e) => !e.expenseDate || String(e.expenseDate).startsWith(taxYear))

  const grossRentalIncome = yearPayments.reduce((s, p) => s + Number(p.amountPaidUGX || 0), 0)
  const loggedExpenses = yearExpenses.reduce((s, e) => s + Number(e.amountUGX || 0), 0)

  // Uganda Income Tax Act (Cap. 340) Rental Tax Computation
  const individualThreshold = 2820000
  const individualTaxable = Math.max(0, grossRentalIncome - individualThreshold)
  const individualTaxPayable = Math.round(individualTaxable * 0.12)

  // Company Rental Tax: 30% on net income, allowable expenses capped at 50% of gross rent
  const maxDeductibleCap = Math.round(grossRentalIncome * 0.5)
  const allowableExpenses = Math.min(loggedExpenses, maxDeductibleCap)
  const companyChargeableIncome = Math.max(0, grossRentalIncome - allowableExpenses)
  const companyTaxPayable = Math.round(companyChargeableIncome * 0.3)

  const estimatedTax = taxpayerType === 'individual' ? individualTaxPayable : companyTaxPayable

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>Uganda Rental Tax (URA) Automation</h2>
          <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Computed under the Uganda Income Tax Act (Cap. 340) • {!isLandlord && 'View-Only Caretaker Access'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select value={taxYear} onChange={(e) => setTaxYear(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
            <option value="2026">FY 2026</option>
            <option value="2025">FY 2025</option>
          </select>
          <select value={taxpayerType} onChange={(e) => setTaxpayerType(e.target.value as any)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, backgroundColor: '#fff' }}>
            <option value="individual">Individual Landlord (12% above UGX 2.82M)</option>
            <option value="company">Registered Company (30% Net, 50% Expense Cap)</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>GROSS RENTAL RECEIPTS ({taxYear})</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4ade80', marginTop: '8px' }}>UGX {Math.round(grossRentalIncome).toLocaleString('en-US')}</div>
        </div>

        <div style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', borderBottom: '3px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>
            {taxpayerType === 'individual' ? 'STATUTORY EXEMPT THRESHOLD' : 'ALLOWABLE EXPENSES (50% CAP)'}
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', marginTop: '8px' }}>
            UGX {(taxpayerType === 'individual' ? individualThreshold : allowableExpenses).toLocaleString('en-US')}
          </div>
        </div>

        <div style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', padding: '16px', borderBottom: '3px solid #ef4444' }}>
          <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 800 }}>ESTIMATED URA RENTAL TAX DUE</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#f87171', marginTop: '8px' }}>UGX {estimatedTax.toLocaleString('en-US')}</div>
        </div>
      </div>

      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', fontSize: '0.86rem', color: '#334155', lineHeight: 1.6 }}>
        <strong style={{ color: '#0f172a', display: 'block', marginBottom: '6px' }}>URA Computation Breakdown ({taxpayerType === 'individual' ? 'Individual Taxpayer' : 'Corporate / Non-Individual Taxpayer'}):</strong>
        {taxpayerType === 'individual' ? (
          <div>
            • Gross Annual Rental Income: <strong>UGX {grossRentalIncome.toLocaleString('en-US')}</strong><br />
            • Less URA Annual Exempt Threshold: <strong>UGX 2,820,000</strong><br />
            • Chargeable Rental Income: <strong>UGX {individualTaxable.toLocaleString('en-US')}</strong><br />
            • URA Rental Tax @ 12%: <strong>UGX {individualTaxPayable.toLocaleString('en-US')}</strong>
          </div>
        ) : (
          <div>
            • Gross Annual Rental Income: <strong>UGX {grossRentalIncome.toLocaleString('en-US')}</strong><br />
            • Total Logged Building Expenses: <strong>UGX {loggedExpenses.toLocaleString('en-US')}</strong> (Statutory 50% Cap: <strong>UGX {maxDeductibleCap.toLocaleString('en-US')}</strong>)<br />
            • Chargeable Net Rental Income: <strong>UGX {companyChargeableIncome.toLocaleString('en-US')}</strong><br />
            • URA Corporate Rental Tax @ 30%: <strong>UGX {companyTaxPayable.toLocaleString('en-US')}</strong>
          </div>
        )}
      </div>
    </div>
  )
}
