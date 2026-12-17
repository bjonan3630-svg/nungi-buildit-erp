'use client'

import React, { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'

type FieldDef = {
  name: string
  label: string
  type: 'text' | 'number' | 'date' | 'textarea' | 'select' | 'relation'
  required?: boolean
  readOnlyOnCreate?: boolean
  placeholder?: string
  options?: { label: string; value: string }[]
  relationTo?: string
  relationLabelKey?: string
}

type ModuleDef = {
  slug: string
  title: string
  badge: string
  summaryCols: { key: string; label: string; isUGX?: boolean; relationKey?: string }[]
  fields: FieldDef[]
}

const MODULES: ModuleDef[] = [
  {
    slug: 'rent-payments',
    title: 'Rent Collections & Receipts',
    badge: 'Collections & Arrears',
    summaryCols: [
      { key: 'receiptNumber', label: 'Receipt #' },
      { key: 'paymentDate', label: 'Date' },
      { key: 'tenant', label: 'Tenant', relationKey: 'tenantName' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'billingPeriod', label: 'Period' },
      { key: 'amountPaidUGX', label: 'Paid (UGX)', isUGX: true },
      { key: 'balanceDueUGX', label: 'Arrears (UGX)', isUGX: true },
      { key: 'paymentStatus', label: 'Status' },
    ],
    fields: [
      {
        name: 'receiptNumber',
        label: 'Receipt # (Auto-generated: NBI-RCT-2026-001)',
        type: 'text',
        readOnlyOnCreate: true,
        placeholder: 'Auto: NBI-RCT-2026-001',
      },
      { name: 'paymentDate', label: 'Payment Date', type: 'date', required: true },
      { name: 'billingPeriod', label: 'Rent Month / Period (e.g. December 2026)', type: 'text', required: true },
      {
        name: 'tenant',
        label: 'Tenant',
        type: 'relation',
        relationTo: 'tenants',
        relationLabelKey: 'tenantName',
        required: true,
      },
      {
        name: 'unit',
        label: 'Shop / Apartment Unit',
        type: 'relation',
        relationTo: 'units',
        relationLabelKey: 'unitCode',
        required: true,
      },
      { name: 'rentExpectedUGX', label: 'Rent Due for Period (UGX)', type: 'number', required: true },
      { name: 'amountPaidUGX', label: 'Amount Paid Now (UGX)', type: 'number', required: true },
      {
        name: 'paymentMethod',
        label: 'Payment Method',
        type: 'select',
        required: true,
        options: [
          { label: 'MTN Mobile Money', value: 'mtn_momo' },
          { label: 'Airtel Money', value: 'airtel_money' },
          { label: 'Bank Deposit / Transfer', value: 'bank' },
          { label: 'Cash at Caretaker Office', value: 'cash' },
        ],
      },
      { name: 'transactionRef', label: 'MoMo / Bank Transaction ID', type: 'text' },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  {
    slug: 'tenants',
    title: 'Tenants & Leases',
    badge: 'Occupancy & Leases',
    summaryCols: [
      { key: 'tenantName', label: 'Tenant / Shop Name' },
      { key: 'tenantPhone', label: 'Phone / WhatsApp' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'leaseStartDate', label: 'Start Date' },
      { key: 'securityDepositUGX', label: 'Deposit (UGX)', isUGX: true },
      { key: 'leaseStatus', label: 'Status' },
    ],
    fields: [
      { name: 'tenantName', label: 'Tenant Full Name / Business Name', type: 'text', required: true },
      { name: 'tenantPhone', label: 'Phone / WhatsApp Number (e.g. 25677...)', type: 'text', required: true },
      { name: 'ninOrTin', label: 'National ID (NIN) or URA TIN', type: 'text' },
      {
        name: 'unit',
        label: 'Assigned Shop / Apartment Unit',
        type: 'relation',
        relationTo: 'units',
        relationLabelKey: 'unitCode',
        required: true,
      },
      { name: 'leaseStartDate', label: 'Lease Start Date', type: 'date', required: true },
      { name: 'leaseEndDate', label: 'Lease End Date (Optional)', type: 'date' },
      { name: 'securityDepositUGX', label: 'Security Deposit Paid (UGX)', type: 'number' },
      {
        name: 'leaseStatus',
        label: 'Lease Status',
        type: 'select',
        options: [
          { label: 'Active Tenant', value: 'active' },
          { label: 'Vacated / Moved Out', value: 'vacated' },
        ],
      },
    ],
  },
  {
    slug: 'units',
    title: 'Shops & Apartment Units',
    badge: 'Estates & Arcades',
    summaryCols: [
      { key: 'unitCode', label: 'Unit #' },
      { key: 'property', label: 'Building / Arcade', relationKey: 'propertyName' },
      { key: 'unitType', label: 'Type' },
      { key: 'monthlyRentUGX', label: 'Monthly Rent (UGX)', isUGX: true },
      { key: 'yakaMeterNumber', label: 'Yaka #' },
      { key: 'occupancyStatus', label: 'Status' },
    ],
    fields: [
      { name: 'unitCode', label: 'Shop / Flat Number (e.g. Shop G-04, Apt 2B)', type: 'text', required: true },
      {
        name: 'property',
        label: 'Building / Arcade',
        type: 'relation',
        relationTo: 'properties',
        relationLabelKey: 'propertyName',
        required: true,
      },
      {
        name: 'unitType',
        label: 'Unit Type',
        type: 'select',
        required: true,
        options: [
          { label: 'Arcade Shop / Lock-up', value: 'arcade_shop' },
          { label: 'Basement / Wholesale Store', value: 'store' },
          { label: '1-Bedroom Apartment', value: '1br_apt' },
          { label: '2-Bedroom Apartment', value: '2br_apt' },
          { label: '3-Bedroom Apartment / Penthouse', value: '3br_apt' },
          { label: 'Studio / Single Room', value: 'studio' },
          { label: 'Office Suite', value: 'office' },
        ],
      },
      { name: 'floorLevel', label: 'Floor / Wing', type: 'text' },
      { name: 'monthlyRentUGX', label: 'Monthly Rent Rate (UGX)', type: 'number', required: true },
      { name: 'yakaMeterNumber', label: 'Yaka Electricity Meter #', type: 'text' },
      { name: 'nwscMeterNumber', label: 'NWSC Water Meter #', type: 'text' },
      {
        name: 'occupancyStatus',
        label: 'Occupancy Status',
        type: 'select',
        options: [
          { label: 'Vacant / Available', value: 'vacant' },
          { label: 'Occupied', value: 'occupied' },
          { label: 'Under Maintenance / Renovation', value: 'maintenance' },
        ],
      },
    ],
  },
  {
    slug: 'properties',
    title: 'Properties & Arcades',
    badge: 'Estates & Arcades',
    summaryCols: [
      { key: 'propertyName', label: 'Building / Arcade Name' },
      { key: 'propertyType', label: 'Category' },
      { key: 'location', label: 'Location' },
      { key: 'caretakerName', label: 'Caretaker' },
      { key: 'caretakerPhone', label: 'Caretaker Phone' },
    ],
    fields: [
      { name: 'propertyName', label: 'Building / Arcade Name', type: 'text', required: true },
      {
        name: 'propertyType',
        label: 'Property Category',
        type: 'select',
        required: true,
        options: [
          { label: 'Commercial Arcade / Shopping Plaza', value: 'arcade' },
          { label: 'Residential Apartments / Flats', value: 'apartments' },
          { label: 'Mixed-Use (Shops + Apartments)', value: 'mixed' },
          { label: 'Warehouses / Stores / Yards', value: 'warehouses' },
        ],
      },
      { name: 'location', label: 'Location / Street (e.g. Kikuubo, Ntinda, Najjera)', type: 'text', required: true },
      { name: 'caretakerName', label: 'Caretaker / Manager Name', type: 'text' },
      { name: 'caretakerPhone', label: 'Caretaker Phone', type: 'text' },
    ],
  },
  {
    slug: 'utilities',
    title: 'Yaka & NWSC Utilities',
    badge: 'Utility Arrears',
    summaryCols: [
      { key: 'billingDate', label: 'Date' },
      { key: 'billingMonth', label: 'Month' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'utilityType', label: 'Utility' },
      { key: 'amountBilledUGX', label: 'Billed (UGX)', isUGX: true },
      { key: 'utilityArrearsUGX', label: 'Arrears (UGX)', isUGX: true },
    ],
    fields: [
      { name: 'billingDate', label: 'Billing Date', type: 'date', required: true },
      { name: 'billingMonth', label: 'Billing Month (e.g. December 2026)', type: 'text', required: true },
      {
        name: 'unit',
        label: 'Shop / Apartment Unit',
        type: 'relation',
        relationTo: 'units',
        relationLabelKey: 'unitCode',
        required: true,
      },
      {
        name: 'utilityType',
        label: 'Utility Type',
        type: 'select',
        required: true,
        options: [
          { label: 'Electricity (Yaka / UEDCL)', value: 'yaka' },
          { label: 'Water (NWSC)', value: 'nwsc' },
          { label: 'Security & Garbage Fee', value: 'security_garbage' },
        ],
      },
      { name: 'amountBilledUGX', label: 'Bill Share (UGX)', type: 'number', required: true },
      { name: 'amountPaidUGX', label: 'Amount Paid (UGX)', type: 'number', required: true },
    ],
  },
  {
    slug: 'expenses',
    title: 'Caretaker & Building Expenses',
    badge: 'Maintenance & Landlord Accounts',
    summaryCols: [
      { key: 'expenseDate', label: 'Date' },
      { key: 'property', label: 'Building / Arcade', relationKey: 'propertyName' },
      { key: 'category', label: 'Category' },
      { key: 'description', label: 'Description' },
      { key: 'amountUGX', label: 'Amount (UGX)', isUGX: true },
    ],
    fields: [
      { name: 'expenseDate', label: 'Expense Date', type: 'date', required: true },
      {
        name: 'property',
        label: 'Building / Arcade',
        type: 'relation',
        relationTo: 'properties',
        relationLabelKey: 'propertyName',
        required: true,
      },
      {
        name: 'category',
        label: 'Expense Category',
        type: 'select',
        required: true,
        options: [
          { label: 'Plumbing, Electrical & Building Repairs', value: 'repairs' },
          { label: 'Security Guards & Cleaning Staff', value: 'security_cleaning' },
          { label: 'Common Area Yaka / Water / Generator Fuel', value: 'common_utilities' },
          { label: 'KCCA Property Rates & URA Rental Tax', value: 'taxes_kcca' },
          { label: 'Caretaker Allowance & Office Supplies', value: 'caretaker_admin' },
        ],
      },
      { name: 'description', label: 'Description', type: 'text', required: true },
      { name: 'paidTo', label: 'Paid To (Technician / Supplier / Authority)', type: 'text', required: true },
      { name: 'amountUGX', label: 'Amount Paid (UGX)', type: 'number', required: true },
    ],
  },
]

const ROLE_LABELS: Record<string, string> = {
  admin: 'Platform Super Admin',
  landlord: 'Landlord / Property Owner',
  manager: 'Arcade Manager / Caretaker',
}
export default function NungiBuildITPortal() {
  const [user, setUser] = useState<any>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [activeTab, setActiveTab] = useState<string>('rent-payments')
  const [records, setRecords] = useState<any[]>([])
  const [relations, setRelations] = useState<Record<string, any[]>>({})
  const [loadingData, setLoadingData] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | string | null>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [summary, setSummary] = useState<any>(null)

  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [updatingPassword, setUpdatingPassword] = useState(false)

  useEffect(() => {
    fetch('/api/users/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) setUser(data.user)
      })
      .finally(() => setAuthChecked(true))
  }, [])

  const currentModule = MODULES.find((m) => m.slug === activeTab) || MODULES[0]

  useEffect(() => {
    if (!user) return
    Promise.all([
      fetch('/api/properties?limit=500', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/units?limit=1000', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/rent-payments?limit=1000', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/utilities?limit=1000', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/expenses?limit=1000', { credentials: 'include' }).then((r) => r.json()),
    ]).then(([propRes, unitRes, payRes, utilRes, expRes]) => {
      const units = unitRes.docs || []
      const payments = payRes.docs || []
      const utilities = utilRes.docs || []
      const expenses = expRes.docs || []

      const occupiedUnits = units.filter((u: any) => u.occupancyStatus === 'occupied').length
      const vacantUnits = units.filter((u: any) => u.occupancyStatus === 'vacant').length
      const monthlyPotential = units
        .filter((u: any) => u.occupancyStatus === 'occupied')
        .reduce((s: number, u: any) => s + Number(u.monthlyRentUGX || 0), 0)

      const totalCollected = payments.reduce((s: number, p: any) => s + Number(p.amountPaidUGX || 0), 0)
      const rentArrears = payments.reduce((s: number, p: any) => s + Number(p.balanceDueUGX || 0), 0)
      const utilityArrears = utilities.reduce((s: number, u: any) => s + Number(u.utilityArrearsUGX || 0), 0)
      const totalExpenses = expenses.reduce((s: number, e: any) => s + Number(e.amountUGX || 0), 0)

      setSummary({
        propertyCount: (propRes.docs || []).length,
        totalUnits: units.length,
        occupiedUnits,
        vacantUnits,
        monthlyPotential,
        totalCollected,
        rentArrears,
        utilityArrears,
        totalExpenses,
        netLandlordIncome: totalCollected - totalExpenses,
      })
    })
  }, [user, records])

  useEffect(() => {
    if (!user || !currentModule) return
    setLoadingData(true)
    setShowForm(false)
    setEditingId(null)
    setFeedback(null)

    const relSlugs = Array.from(
      new Set(currentModule.fields.filter((f) => f.relationTo).map((f) => f.relationTo!)),
    )

    Promise.all([
      fetch(`/api/${currentModule.slug}?limit=100&sort=-createdAt`, { credentials: 'include' }).then((r) => r.json()),
      ...relSlugs.map((slug) =>
        fetch(`/api/${slug}?limit=300`, { credentials: 'include' })
          .then((r) => r.json())
          .then((d) => ({ slug, docs: d.docs || [] })),
      ),
    ])
      .then(([mainRes, ...relResults]) => {
        setRecords(mainRes.docs || [])
        const relMap: Record<string, any[]> = {}
        for (const r of relResults as { slug: string; docs: any[] }[]) {
          relMap[r.slug] = r.docs
        }
        setRelations(relMap)
      })
      .finally(() => setLoadingData(false))
  }, [user, activeTab])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoggingIn(true)
    setAuthError('')
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok || !data?.user) {
        setAuthError(data?.errors?.[0]?.message || 'Invalid email or password.')
      } else {
        setUser(data.user)
      }
    } catch {
      setAuthError('Network error while signing in.')
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/users/logout', { method: 'POST', credentials: 'include' })
    setUser(null)
    setRecords([])
    setSummary(null)
    setShowPasswordModal(false)
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault()
    setPasswordMsg(null)
    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'err', text: 'Password must be at least 6 characters.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'err', text: 'New password and confirmation do not match.' })
      return
    }
    setUpdatingPassword(true)
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: newPassword }),
      })
      if (!res.ok) {
        setPasswordMsg({ type: 'err', text: 'Could not update password.' })
      } else {
        setPasswordMsg({ type: 'ok', text: 'Password updated successfully!' })
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch {
      setPasswordMsg({ type: 'err', text: 'Network error while updating password.' })
    } finally {
      setUpdatingPassword(false)
    }
  }
  function exportCSV() {
    if (!currentModule || records.length === 0) return
    const headers = currentModule.summaryCols.map((c) => c.label)
    const rows = records.map((doc) =>
      currentModule.summaryCols.map((col) => {
        let val = doc[col.key]
        if (col.relationKey && val && typeof val === 'object') val = val[col.relationKey]
        else if (col.key.toLowerCase().includes('date') && val) {
          val = new Date(val).toLocaleDateString('en-GB')
        }
        const str = val === undefined || val === null ? '' : String(val)
        return `"${str.replace(/"/g, '""')}"`
      }),
    )
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nungi-buildit-${currentModule.slug}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function downloadRentReceiptPDF(doc: any) {
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const estateName = user?.companyOrEstateName || 'Nungi-BuildIT Property Management'
    const tenantName = typeof doc.tenant === 'object' ? doc.tenant?.tenantName : 'Tenant'
    const unitCode = typeof doc.unit === 'object' ? doc.unit?.unitCode : 'Unit'
    const dateStr = doc.paymentDate ? new Date(doc.paymentDate).toLocaleDateString('en-GB') : ''

    pdf.setFillColor(15, 23, 42)
    pdf.rect(0, 0, 210, 42, 'F')
    pdf.setFillColor(217, 119, 6)
    pdf.rect(0, 42, 210, 2.5, 'F')

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(17)
    pdf.setTextColor(251, 191, 36)
    pdf.text(String(estateName).toUpperCase(), 14, 18)

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(203, 213, 225)
    pdf.text('Powered by Nungi-BuildIT ERP • Estate & Arcade Management', 14, 25)

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(16)
    pdf.setTextColor(255, 255, 255)
    pdf.text('OFFICIAL RENT RECEIPT', 196, 18, { align: 'right' })
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9.5)
    pdf.text(`Receipt #: ${doc.receiptNumber || ''}`, 196, 25, { align: 'right' })
    pdf.text(`Date: ${dateStr}`, 196, 31, { align: 'right' })

    let y = 58
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.setTextColor(15, 23, 42)
    pdf.text(`Received From: ${tenantName}`, 14, y)
    y += 7
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.text(`Shop / Apartment Unit: ${unitCode}`, 14, y)
    y += 6
    pdf.text(`Rent Billing Period: ${doc.billingPeriod || ''}`, 14, y)
    y += 6
    pdf.text(
      `Payment Method: ${String(doc.paymentMethod || '').toUpperCase()}${doc.transactionRef ? ` (Ref: ${doc.transactionRef})` : ''}`,
      14,
      y,
    )
    y += 14

    pdf.setFillColor(241, 245, 249)
    pdf.rect(14, y, 182, 34, 'F')
    pdf.setDrawColor(203, 213, 225)
    pdf.rect(14, y, 182, 34)

    pdf.setFont('helvetica', 'bold')
    pdf.text('Rent Due for Period:', 20, y + 9)
    pdf.text(`UGX ${Number(doc.rentExpectedUGX || 0).toLocaleString('en-US')}`, 190, y + 9, { align: 'right' })

    pdf.setTextColor(22, 163, 74)
    pdf.text('Amount Paid Now:', 20, y + 19)
    pdf.text(`UGX ${Number(doc.amountPaidUGX || 0).toLocaleString('en-US')}`, 190, y + 19, { align: 'right' })

    pdf.setTextColor(Number(doc.balanceDueUGX || 0) > 0 ? 220 : 15, 38, 38)
    pdf.text('Balance / Arrears Remaining:', 20, y + 29)
    pdf.text(`UGX ${Number(doc.balanceDueUGX || 0).toLocaleString('en-US')}`, 190, y + 29, { align: 'right' })

    y += 58
    pdf.setTextColor(15, 23, 42)
    pdf.setFont('helvetica', 'normal')
    pdf.line(14, y, 80, y)
    pdf.line(130, y, 196, y)
    pdf.text(`Issued By: ${user?.fullName || 'Caretaker'}`, 14, y + 6)
    pdf.text('Tenant Signature / Stamp', 130, y + 6)

    pdf.save(`Rent-Receipt-${doc.receiptNumber || 'NBI'}.pdf`)
  }

  function sendWhatsAppReminder(doc: any) {
    const tenantObj = typeof doc.tenant === 'object' ? doc.tenant : null
    const unitObj = typeof doc.unit === 'object' ? doc.unit : null
    const rawPhone = String(tenantObj?.tenantPhone || '').replace(/[^0-9]/g, '')
    const phone = rawPhone.startsWith('0') ? `256${rawPhone.slice(1)}` : rawPhone
    const estate = user?.companyOrEstateName || 'Management'
    const msg = `Hello ${tenantObj?.tenantName || 'Tenant'}, friendly rent reminder from ${estate} for Unit ${unitObj?.unitCode || ''} (${doc.billingPeriod || ''}). Balance due: UGX ${Number(doc.balanceDueUGX || 0).toLocaleString('en-US')}. Receipt Ref: ${doc.receiptNumber || ''}. Thank you.`
    const url = phone
      ? `https://wa.me{phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me{encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  function openCreateForm() {
    if (!currentModule) return
    const initial: Record<string, any> = {}
    const today = new Date().toISOString().slice(0, 10)
    for (const f of currentModule.fields) {
      if (f.readOnlyOnCreate) initial[f.name] = ''
      else if (f.type === 'date' && f.required) initial[f.name] = today
      else if (f.type === 'select' && f.options?.[0]) initial[f.name] = f.options[0].value
      else initial[f.name] = ''
    }
    setFormValues(initial)
    setEditingId(null)
    setShowForm(true)
    setFeedback(null)
  }

  function openEditForm(doc: any) {
    if (!currentModule) return
    const initial: Record<string, any> = {}
    for (const f of currentModule.fields) {
      if (f.type === 'date' && doc[f.name]) initial[f.name] = String(doc[f.name]).slice(0, 10)
      else if (f.type === 'relation') {
        initial[f.name] = typeof doc[f.name] === 'object' ? doc[f.name]?.id : doc[f.name] || ''
      } else {
        initial[f.name] = doc[f.name] ?? ''
      }
    }
    setFormValues(initial)
    setEditingId(doc.id)
    setShowForm(true)
    setFeedback(null)
  }

  function handleFieldChange(fieldName: string, value: string) {
    if (currentModule?.slug === 'rent-payments' && fieldName === 'unit') {
      const selectedUnit = (relations['units'] || []).find((u: any) => String(u.id) === String(value))
      setFormValues((prev) => ({
        ...prev,
        unit: value,
        rentExpectedUGX: selectedUnit?.monthlyRentUGX ?? prev.rentExpectedUGX,
      }))
      return
    }
    setFormValues((prev) => ({ ...prev, [fieldName]: value }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!currentModule) return
    setSaving(true)
    setFeedback(null)

    try {
      const payloadBody: Record<string, any> = {}
      for (const f of currentModule.fields) {
        if (f.readOnlyOnCreate && !editingId) continue
        const val = formValues[f.name]
        if (val === '' || val === undefined) continue
        if (f.type === 'number' || f.type === 'relation') payloadBody[f.name] = Number(val)
        else payloadBody[f.name] = val
      }

      const url = editingId ? `/api/${currentModule.slug}/${editingId}` : `/api/${currentModule.slug}`
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payloadBody),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.errors?.[0]?.message || 'Could not save entry.' })
      } else {
        const saved = data?.doc || data
        setFeedback({
          type: 'ok',
          text: editingId
            ? 'Updated successfully.'
            : saved?.receiptNumber
              ? `Saved! Receipt #: ${saved.receiptNumber}`
              : 'Saved successfully.',
        })
        setShowForm(false)
        setEditingId(null)
        const refresh = await fetch(`/api/${currentModule.slug}?limit=100&sort=-createdAt`, {
          credentials: 'include',
        }).then((r) => r.json())
        setRecords(refresh.docs || [])
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while saving.' })
    } finally {
      setSaving(false)
    }
  }
  if (!authChecked) {
    return <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>Loading Nungi-BuildIT ERP...</div>
  }

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f172a',
          padding: '20px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{
            width: '100%',
            maxWidth: '410px',
            backgroundColor: '#1e293b',
            color: '#f8fafc',
            padding: '28px',
            borderRadius: '14px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
            borderTop: '4px solid #d97706',
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fbbf24', letterSpacing: '0.06em' }}>
            NUNGI-BUILDIT ERP
          </div>
          <h1 style={{ margin: '4px 0 6px 0', fontSize: '1.35rem' }}>
            Estate &amp; Arcade Management Portal
          </h1>
          <p style={{ margin: '0 0 20px 0', fontSize: '0.86rem', color: '#94a3b8' }}>
            Sign in with your Landlord, Arcade Manager, or Caretaker account.
          </p>

          {authError && (
            <div
              style={{
                backgroundColor: '#7f1d1d',
                color: '#fecaca',
                padding: '10px 12px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                marginBottom: '14px',
              }}
            >
              {authError}
            </div>
          )}

          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#fff',
              marginBottom: '14px',
              boxSizing: 'border-box',
            }}
          />

          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#fff',
              marginBottom: '18px',
              boxSizing: 'border-box',
            }}
          />

          <button
            type="submit"
            disabled={loggingIn}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#d97706',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
            }}
          >
            {loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
      <header
        style={{
          backgroundColor: '#0f172a',
          color: '#fff',
          padding: '14px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          borderBottom: '3px solid #d97706',
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fbbf24' }}>
            NUNGI-BUILDIT ERP
            {user.companyOrEstateName ? ` — ${user.companyOrEstateName}` : ''}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '2px' }}>
            {user.fullName} • <strong>{ROLE_LABELS[user.role] || user.role}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {user.role === 'admin' && (
            <a
              href="/admin"
              style={{
                padding: '7px 12px',
                borderRadius: '7px',
                backgroundColor: '#1e293b',
                color: '#fbbf24',
                textDecoration: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
                border: '1px solid #334155',
              }}
            >
              Super Admin Panel →
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setShowPasswordModal(!showPasswordModal)
              setPasswordMsg(null)
            }}
            style={{
              padding: '7px 12px',
              borderRadius: '7px',
              border: '1px solid #475569',
              backgroundColor: 'transparent',
              color: '#e2e8f0',
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Change Password
          </button>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: '7px 12px',
              borderRadius: '7px',
              border: '1px solid #475569',
              backgroundColor: 'transparent',
              color: '#fff',
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <nav
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          padding: '12px 20px',
          backgroundColor: '#fff',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        {MODULES.map((mod) => {
          const active = mod.slug === currentModule?.slug
          return (
            <button
              key={mod.slug}
              onClick={() => setActiveTab(mod.slug)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: active ? 'none' : '1px solid #cbd5e1',
                backgroundColor: active ? '#0f172a' : '#f8fafc',
                color: active ? '#fbbf24' : '#1e293b',
                fontWeight: 700,
                fontSize: '0.85rem',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {mod.title}
            </button>
          )
        })}
      </nav>

      <main style={{ maxWidth: '1080px', margin: '0 auto', padding: '20px' }}>
        {showPasswordModal && (
          <form
            onSubmit={handlePasswordChange}
            style={{
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '18px',
              marginBottom: '20px',
              maxWidth: '440px',
            }}
          >
            <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>Change Password</h3>
            {passwordMsg && (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: '6px',
                  marginBottom: '10px',
                  fontSize: '0.84rem',
                  backgroundColor: passwordMsg.type === 'ok' ? '#dcfce7' : '#fee2e2',
                  color: passwordMsg.type === 'ok' ? '#166534' : '#991b1b',
                }}
              >
                {passwordMsg.text}
              </div>
            )}
            <input
              type="password"
              required
              placeholder="New password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '10px', boxSizing: 'border-box' }}
            />
            <input
              type="password"
              required
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="submit"
                disabled={updatingPassword}
                style={{ padding: '8px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                {updatingPassword ? 'Updating...' : 'Update'}
              </button>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                style={{ padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </form>
        )}
        {summary && (
          <section
            style={{
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '18px',
              marginBottom: '22px',
            }}
          >
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1.1rem', color: '#0f172a' }}>
              Landlord &amp; Arcade Portfolio Overview
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
                gap: '12px',
              }}
            >
              <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Occupancy ({summary.propertyCount} Properties)</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                  {summary.occupiedUnits} / {summary.totalUnits} Units Occupied
                </div>
                <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '3px' }}>
                  Vacant Units: <strong>{summary.vacantUnits}</strong> • Expected/Mo: UGX{' '}
                  {Math.round(summary.monthlyPotential).toLocaleString('en-US')}
                </div>
              </div>

              <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total Rent Collected</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>
                  UGX {Math.round(summary.totalCollected).toLocaleString('en-US')}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '3px' }}>
                  Rent Arrears Due: <strong>UGX {Math.round(summary.rentArrears).toLocaleString('en-US')}</strong>
                </div>
              </div>

              <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Building Expenses &amp; Utilities</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>
                  UGX {Math.round(summary.totalExpenses).toLocaleString('en-US')}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '3px' }}>
                  Tenant Yaka/NWSC Arrears: UGX {Math.round(summary.utilityArrears).toLocaleString('en-US')}
                </div>
              </div>

              <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#0f172a', color: '#fff' }}>
                <div style={{ fontSize: '0.8rem', color: '#fbbf24' }}>Net Landlord Income</div>
                <div
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: summary.netLandlordIncome >= 0 ? '#4ade80' : '#f87171',
                    marginTop: '4px',
                  }}
                >
                  UGX {Math.round(summary.netLandlordIncome).toLocaleString('en-US')}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '3px' }}>
                  Rent Collected minus Caretaker Expenses
                </div>
              </div>
            </div>
          </section>
        )}

        {currentModule && (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#d97706' }}>
                  {currentModule.badge}
                </span>
                <h2 style={{ margin: '2px 0 0 0', fontSize: '1.35rem', color: '#0f172a' }}>
                  {currentModule.title}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {records.length > 0 && (
                  <button
                    type="button"
                    onClick={exportCSV}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#fff',
                      color: '#0f172a',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                    }}
                  >
                    Export CSV / Excel
                  </button>
                )}
                {!showForm && (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#16a34a',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                    }}
                  >
                    + Add New Entry
                  </button>
                )}
              </div>
            </div>

            {feedback && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  backgroundColor: feedback.type === 'ok' ? '#dcfce7' : '#fee2e2',
                  color: feedback.type === 'ok' ? '#166534' : '#991b1b',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                {feedback.text}
              </div>
            )}

            {showForm && (
              <form
                onSubmit={handleSave}
                style={{
                  backgroundColor: '#fff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '12px',
                  padding: '20px',
                  marginBottom: '22px',
                }}
              >
                <h3 style={{ margin: '0 0 14px 0', fontSize: '1.05rem', color: '#0f172a' }}>
                  {editingId ? `Update ${currentModule.title}` : `New ${currentModule.title}`}
                </h3>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                    gap: '14px',
                  }}
                >
                  {currentModule.fields.map((field) => (
                    <div
                      key={field.name}
                      style={{ gridColumn: field.type === 'textarea' ? '1 / -1' : undefined }}
                    >
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '5px' }}>
                        {field.label} {field.required ? '*' : ''}
                      </label>

                      {field.readOnlyOnCreate && !editingId ? (
                        <input
                          type="text"
                          disabled
                          value={field.placeholder || 'Auto-generated upon save'}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '7px',
                            border: '1px dashed #94a3b8',
                            backgroundColor: '#f1f5f9',
                            color: '#475569',
                            fontWeight: 600,
                            boxSizing: 'border-box',
                          }}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          required={field.required}
                          value={formValues[field.name] ?? ''}
                          onChange={(e) => handleFieldChange(field.name, e.target.value)}
                          style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}
                        >
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'relation' ? (
                        <select
                          required={field.required}
                          value={formValues[field.name] ?? ''}
                          onChange={(e) => handleFieldChange(field.name, e.target.value)}
                          style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}
                        >
                          <option value="">-- Select --</option>
                          {(relations[field.relationTo!] || []).map((rel: any) => (
                            <option key={rel.id} value={rel.id}>
                              {rel[field.relationLabelKey || 'id']}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          required={field.required}
                          rows={2}
                          value={formValues[field.name] ?? ''}
                          onChange={(e) => handleFieldChange(field.name, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '7px',
                            border: '1px solid #cbd5e1',
                            boxSizing: 'border-box',
                          }}
                        />
                      ) : (
                        <input
                          type={field.type}
                          required={field.required}
                          readOnly={field.readOnlyOnCreate && Boolean(editingId)}
                          value={formValues[field.name] ?? ''}
                          onChange={(e) => handleFieldChange(field.name, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '7px',
                            border: '1px solid #cbd5e1',
                            boxSizing: 'border-box',
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#0f172a',
                      color: '#fbbf24',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit Entry'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false)
                      setEditingId(null)
                    }}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#fff',
                      color: '#334155',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
              {loadingData ? (
                <div style={{ padding: '24px', color: '#64748b' }}>Loading records...</div>
              ) : records.length === 0 ? (
                <div style={{ padding: '24px', color: '#64748b' }}>No records found in {currentModule.title} yet.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                      {currentModule.summaryCols.map((col) => (
                        <th key={col.key} style={{ padding: '12px 14px', color: '#334155', fontWeight: 700 }}>
                          {col.label}
                        </th>
                      ))}
                      <th style={{ padding: '12px 14px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((doc) => (
                      <tr key={doc.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                        {currentModule.summaryCols.map((col) => {
                          let val = doc[col.key]
                          if (col.relationKey && val && typeof val === 'object') val = val[col.relationKey]
                          else if (col.isUGX && val !== undefined && val !== null) {
                            val = `UGX ${Number(val).toLocaleString('en-US')}`
                          } else if (col.key.toLowerCase().includes('date') && val) {
                            val = new Date(val).toLocaleDateString('en-GB')
                          }
                          return (
                            <td key={col.key} style={{ padding: '11px 14px', color: '#1e293b' }}>
                              {val ?? '—'}
                            </td>
                          )
                        })}
                        <td style={{ padding: '11px 14px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => openEditForm(doc)}
                            style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #2563eb', backgroundColor: '#eff6ff', color: '#1d4ed8', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                          >
                            Edit
                          </button>
                          {currentModule.slug === 'rent-payments' && (
                            <>
                              <button
                                type="button"
                                onClick={() => downloadRentReceiptPDF(doc)}
                                style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #16a34a', backgroundColor: '#f0fdf4', color: '#15803d', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                              >
                                Download PDF
                              </button>
                              {Number(doc.balanceDueUGX || 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={() => sendWhatsAppReminder(doc)}
                                  style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #d97706', backgroundColor: '#fffbeb', color: '#b45309', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                                >
                                  WhatsApp Arrears
                                </button>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
