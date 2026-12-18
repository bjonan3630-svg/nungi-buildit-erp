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

type ColDef = {
  key: string
  label: string
  isUGX?: boolean
  relationKey?: string
  defaultHidden?: boolean
}

type ModuleDef = {
  slug: string
  title: string
  shortLabel: string
  icon: string
  badge: string
  summaryCols: ColDef[]
  fields: FieldDef[]
}

const MODULES: ModuleDef[] = [
  {
    slug: 'rent-payments',
    title: 'Rent Collections & Receipts',
    shortLabel: 'Rent & Receipts',
    icon: '💳',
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
      { key: 'paymentMethod', label: 'Method', defaultHidden: true },
      { key: 'transactionRef', label: 'Tx Ref', defaultHidden: true },
    ],
    fields: [
      { name: 'receiptNumber', label: 'Receipt # (Auto-generated)', type: 'text', readOnlyOnCreate: true, placeholder: 'Auto: NBI-RCT-2026-001' },
      { name: 'paymentDate', label: 'Payment Date', type: 'date', required: true },
      { name: 'billingPeriod', label: 'Rent Month / Period (e.g. December 2026)', type: 'text', required: true },
      { name: 'tenant', label: 'Tenant', type: 'relation', relationTo: 'tenants', relationLabelKey: 'tenantName', required: true },
      { name: 'unit', label: 'Shop / Apartment Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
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
    shortLabel: 'Tenants & Leases',
    icon: '👥',
    badge: 'Occupancy & Move-Outs',
    summaryCols: [
      { key: 'tenantName', label: 'Tenant / Shop Name' },
      { key: 'tenantPhone', label: 'Phone / WhatsApp' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'securityDepositUGX', label: 'Deposit (UGX)', isUGX: true },
      { key: 'damageDeductionsUGX', label: 'Damages (UGX)', isUGX: true },
      { key: 'depositRefundedUGX', label: 'Refundable (UGX)', isUGX: true },
      { key: 'extraDamageOwedUGX', label: 'Extra Owed (UGX)', isUGX: true },
      { key: 'leaseStatus', label: 'Status' },
      { key: 'ninOrTin', label: 'NIN / TIN', defaultHidden: true },
      { key: 'moveOutDate', label: 'Move-Out Date', defaultHidden: true },
    ],
    fields: [
      { name: 'tenantName', label: 'Tenant Full Name / Business Name', type: 'text', required: true },
      { name: 'tenantPhone', label: 'Phone / WhatsApp Number (e.g. 25677...)', type: 'text', required: true },
      { name: 'ninOrTin', label: 'National ID (NIN) or URA TIN', type: 'text' },
      { name: 'unit', label: 'Assigned Shop / Apartment Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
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
      { name: 'moveOutDate', label: 'Actual Move-Out Date (When Vacated)', type: 'date' },
      { name: 'damageDeductionsUGX', label: 'Move-Out Damages & Cleaning Deductions (UGX)', type: 'number' },
      { name: 'damageNotes', label: 'Damage Inspection Notes (e.g. broken window UGX 80,000)', type: 'textarea' },
    ],
  },
  {
    slug: 'units',
    title: 'Shops & Apartment Units',
    shortLabel: 'Units & Shops',
    icon: '🏬',
    badge: 'Estates & Arcades',
    summaryCols: [
      { key: 'unitCode', label: 'Unit #' },
      { key: 'property', label: 'Building / Arcade', relationKey: 'propertyName' },
      { key: 'unitType', label: 'Type' },
      { key: 'monthlyRentUGX', label: 'Monthly Rent (UGX)', isUGX: true },
      { key: 'occupancyStatus', label: 'Status' },
      { key: 'yakaMeterNumber', label: 'Yaka #', defaultHidden: true },
      { key: 'nwscMeterNumber', label: 'NWSC #', defaultHidden: true },
    ],
    fields: [
      { name: 'unitCode', label: 'Shop / Flat Number (e.g. Shop G-04, Apt 2B)', type: 'text', required: true },
      { name: 'property', label: 'Building / Arcade', type: 'relation', relationTo: 'properties', relationLabelKey: 'propertyName', required: true },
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
    shortLabel: 'Properties',
    icon: '🏢',
    badge: 'Portfolio Buildings',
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
    slug: 'work-orders',
    title: 'Work Orders & Maintenance Tickets',
    shortLabel: 'Work Orders',
    icon: '🔧',
    badge: 'Repairs & Subcontractors',
    summaryCols: [
      { key: 'ticketNumber', label: 'Ticket #' },
      { key: 'reportedDate', label: 'Date' },
      { key: 'property', label: 'Property', relationKey: 'propertyName' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'priority', label: 'Priority' },
      { key: 'issueDescription', label: 'Issue' },
      { key: 'assignedTechnician', label: 'Technician' },
      { key: 'actualCostUGX', label: 'Actual Cost (UGX)', isUGX: true },
      { key: 'status', label: 'Status' },
      { key: 'estimatedCostUGX', label: 'Estimate (UGX)', isUGX: true, defaultHidden: true },
    ],
    fields: [
      { name: 'ticketNumber', label: 'Ticket # (Auto-generated)', type: 'text', readOnlyOnCreate: true, placeholder: 'Auto: NBI-WO-2026-001' },
      { name: 'reportedDate', label: 'Date Reported', type: 'date', required: true },
      { name: 'property', label: 'Building / Arcade', type: 'relation', relationTo: 'properties', relationLabelKey: 'propertyName', required: true },
      { name: 'unit', label: 'Affected Unit / Shop (Optional)', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode' },
      {
        name: 'category',
        label: 'Repair Category',
        type: 'select',
        required: true,
        options: [
          { label: 'Plumbing & Water Leaks', value: 'plumbing_electrical' },
          { label: 'Electrical, Lights & Yaka Wiring', value: 'electrical' },
          { label: 'Doors, Locks, Windows & Painting', value: 'carpentry_painting' },
          { label: 'Roofing, Drainage & Masonry', value: 'structural' },
          { label: 'Cleaning, Pest Control & Compound', value: 'cleaning_pest' },
        ],
      },
      {
        name: 'priority',
        label: 'Priority Level',
        type: 'select',
        required: true,
        options: [
          { label: 'Urgent (Immediate Action)', value: 'urgent' },
          { label: 'High Priority', value: 'high' },
          { label: 'Normal', value: 'normal' },
        ],
      },
      { name: 'issueDescription', label: 'Issue / Repair Description', type: 'text', required: true },
      { name: 'assignedTechnician', label: 'Assigned Technician / Subcontractor', type: 'text' },
      { name: 'technicianPhone', label: 'Technician Phone / WhatsApp (e.g. 25677...)', type: 'text' },
      { name: 'estimatedCostUGX', label: 'Estimated Cost (UGX)', type: 'number' },
      { name: 'actualCostUGX', label: 'Actual Cost Paid (UGX — auto-logs to Expenses when Completed)', type: 'number' },
      {
        name: 'status',
        label: 'Ticket Status',
        type: 'select',
        required: true,
        options: [
          { label: 'Open / Reported', value: 'open' },
          { label: 'In Progress', value: 'in_progress' },
          { label: 'Completed (Logs Expense)', value: 'completed' },
        ],
      },
    ],
  },
  {
    slug: 'utilities',
    title: 'Yaka & NWSC Utilities',
    shortLabel: 'Utilities',
    icon: '⚡',
    badge: 'Utility Arrears',
    summaryCols: [
      { key: 'billingDate', label: 'Date' },
      { key: 'billingMonth', label: 'Month' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'utilityType', label: 'Utility' },
      { key: 'amountBilledUGX', label: 'Billed (UGX)', isUGX: true },
      { key: 'amountPaidUGX', label: 'Paid (UGX)', isUGX: true, defaultHidden: true },
      { key: 'utilityArrearsUGX', label: 'Arrears (UGX)', isUGX: true },
    ],
    fields: [
      { name: 'billingDate', label: 'Billing Date', type: 'date', required: true },
      { name: 'billingMonth', label: 'Billing Month (e.g. December 2026)', type: 'text', required: true },
      { name: 'unit', label: 'Shop / Apartment Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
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
    shortLabel: 'Expenses & Tax',
    icon: '🛠️',
    badge: 'Maintenance & URA/KCCA',
    summaryCols: [
      { key: 'expenseDate', label: 'Date' },
      { key: 'property', label: 'Building / Arcade', relationKey: 'propertyName' },
      { key: 'category', label: 'Category' },
      { key: 'description', label: 'Description' },
      { key: 'paidTo', label: 'Paid To', defaultHidden: true },
      { key: 'amountUGX', label: 'Amount (UGX)', isUGX: true },
    ],
    fields: [
      { name: 'expenseDate', label: 'Expense Date', type: 'date', required: true },
      { name: 'property', label: 'Building / Arcade', type: 'relation', relationTo: 'properties', relationLabelKey: 'propertyName', required: true },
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

  const [activeTab, setActiveTab] = useState<string>('dashboard')
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [allData, setAllData] = useState<{
    properties: any[]
    units: any[]
    tenants: any[]
    payments: any[]
    utilities: any[]
    expenses: any[]
    workOrders: any[]
  }>({
    properties: [],
    units: [],
    tenants: [],
    payments: [],
    utilities: [],
    expenses: [],
    workOrders: [],
  })

  const [loadingData, setLoadingData] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | string | null>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const [showColModal, setShowColModal] = useState(false)
  const [visibleCols, setVisibleCols] = useState<Record<string, string[]>>({})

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

  async function refreshPortfolio() {
    if (!user) return
    setLoadingData(true)
    try {
      const [propRes, unitRes, tenantRes, payRes, utilRes, expRes, woRes] = await Promise.all([
        fetch('/api/properties?limit=500&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/units?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/tenants?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/rent-payments?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/utilities?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/expenses?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/work-orders?limit=1000&sort=-createdAt', { credentials: 'include' }).then((r) => r.json()),
      ])
      setAllData({
        properties: propRes.docs || [],
        units: unitRes.docs || [],
        tenants: tenantRes.docs || [],
        payments: payRes.docs || [],
        utilities: utilRes.docs || [],
        expenses: expRes.docs || [],
        workOrders: woRes.docs || [],
      })
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (user) refreshPortfolio()
  }, [user])

  const getId = (val: any) => (val && typeof val === 'object' ? String(val.id) : val ? String(val) : '')

  const unitToPropertyMap: Record<string, string> = {}
  for (const u of allData.units) {
    unitToPropertyMap[String(u.id)] = getId(u.property)
  }

  const matchesProperty = (propId: string) => selectedPropertyId === 'all' || propId === selectedPropertyId

  const filteredUnits = allData.units.filter((u) => matchesProperty(getId(u.property)))
  const filteredTenants = allData.tenants.filter((t) => matchesProperty(unitToPropertyMap[getId(t.unit)] || ''))
  const filteredPayments = allData.payments.filter((p) => matchesProperty(unitToPropertyMap[getId(p.unit)] || ''))
  const filteredUtilities = allData.utilities.filter((u) => matchesProperty(unitToPropertyMap[getId(u.unit)] || ''))
  const filteredExpenses = allData.expenses.filter((e) => matchesProperty(getId(e.property)))
  const filteredProperties = allData.properties.filter((p) => matchesProperty(String(p.id)))
  const filteredWorkOrders = allData.workOrders.filter((w) => matchesProperty(getId(w.property)))

  const occupiedUnits = filteredUnits.filter((u) => u.occupancyStatus === 'occupied').length
  const vacantUnits = filteredUnits.filter((u) => u.occupancyStatus === 'vacant').length
  const maintenanceUnits = filteredUnits.filter((u) => u.occupancyStatus === 'maintenance').length
  const totalUnits = filteredUnits.length
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0

  const totalCollected = filteredPayments.reduce((s, p) => s + Number(p.amountPaidUGX || 0), 0)
  const rentArrears = filteredPayments.reduce((s, p) => s + Number(p.balanceDueUGX || 0), 0)
  const utilityArrears = filteredUtilities.reduce((s, u) => s + Number(u.utilityArrearsUGX || 0), 0)
  const totalExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amountUGX || 0), 0)
  const taxAndRatesTotal = filteredExpenses
    .filter((e) => e.category === 'taxes_kcca')
    .reduce((s, e) => s + Number(e.amountUGX || 0), 0)

  let depositsHeldInTrust = 0
  let recoveredMaintenanceFunds = 0
  for (const t of filteredTenants) {
    const dep = Number(t.securityDepositUGX || 0)
    const ded = Number(t.damageDeductionsUGX || 0)
    if (t.leaseStatus === 'active') depositsHeldInTrust += dep
    else recoveredMaintenanceFunds += Math.min(dep, ded)
  }

  const netLandlordIncome = totalCollected + recoveredMaintenanceFunds - totalExpenses

  const openTickets = filteredWorkOrders.filter((w) => w.status === 'open').length
  const inProgressTickets = filteredWorkOrders.filter((w) => w.status === 'in_progress').length
  const urgentTickets = filteredWorkOrders.filter((w) => w.priority === 'urgent' && w.status !== 'completed').length

  const currentModule = MODULES.find((m) => m.slug === activeTab) || null

  const getActiveCols = (mod: ModuleDef) => {
    const saved = visibleCols[mod.slug]
    if (saved && saved.length > 0) return mod.summaryCols.filter((c) => saved.includes(c.key))
    return mod.summaryCols.filter((c) => !c.defaultHidden)
  }

  const toggleColumn = (slug: string, key: string) => {
    const mod = MODULES.find((m) => m.slug === slug)
    if (!mod) return
    const current = getActiveCols(mod).map((c) => c.key)
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
    if (next.length === 0) return
    setVisibleCols((prev) => ({ ...prev, [slug]: next }))
  }

  const getModuleRecords = (slug: string) => {
    const base =
      slug === 'rent-payments'
        ? filteredPayments
        : slug === 'tenants'
          ? filteredTenants
          : slug === 'units'
            ? filteredUnits
            : slug === 'properties'
              ? filteredProperties
              : slug === 'work-orders'
                ? filteredWorkOrders
                : slug === 'utilities'
                  ? filteredUtilities
                  : filteredExpenses

    if (!searchQuery.trim()) return base
    const q = searchQuery.toLowerCase()
    return base.filter((doc) => JSON.stringify(doc).toLowerCase().includes(q))
  }

  const getRelationList = (slug: string) => {
    if (slug === 'properties') return allData.properties
    if (slug === 'units') return allData.units
    if (slug === 'tenants') return allData.tenants
    return []
  }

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
      if (!res.ok || !data?.user) setAuthError(data?.errors?.[0]?.message || 'Invalid email or password.')
      else setUser(data.user)
    } catch {
      setAuthError('Network error while signing in.')
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/users/logout', { method: 'POST', credentials: 'include' })
    setUser(null)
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
      if (!res.ok) setPasswordMsg({ type: 'err', text: 'Could not update password.' })
      else {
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
    if (!currentModule) return
    const rowsData = getModuleRecords(currentModule.slug)
    if (rowsData.length === 0) return
    const cols = getActiveCols(currentModule)
    const headers = cols.map((c) => c.label)
    const rows = rowsData.map((doc) =>
      cols.map((col) => {
        let val = doc[col.key]
        if (col.relationKey && val && typeof val === 'object') val = val[col.relationKey]
        else if (col.key.toLowerCase().includes('date') && val) val = new Date(val).toLocaleDateString('en-GB')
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
    pdf.text(`Payment Method: ${String(doc.paymentMethod || '').toUpperCase()}${doc.transactionRef ? ` (Ref: ${doc.transactionRef})` : ''}`, 14, y)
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
    const url = phone ? `https://wa.me{phone}?text=${encodeURIComponent(msg)}` : `https://wa.me{encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  function sendTechnicianWhatsApp(doc: any) {
    const propObj = typeof doc.property === 'object' ? doc.property : null
    const unitObj = typeof doc.unit === 'object' ? doc.unit : null
    const rawPhone = String(doc.technicianPhone || '').replace(/[^0-9]/g, '')
    const phone = rawPhone.startsWith('0') ? `256${rawPhone.slice(1)}` : rawPhone
    const msg = `Work Order ${doc.ticketNumber || ''} (${String(doc.priority || '').toUpperCase()}): ${doc.issueDescription}. Location: ${propObj?.propertyName || ''} ${unitObj?.unitCode ? `- Unit ${unitObj.unitCode}` : ''}. Assigned to: ${doc.assignedTechnician || 'Technician'}.`
    const url = phone ? `https://wa.me{phone}?text=${encodeURIComponent(msg)}` : `https://wa.me{encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  function openCreateForm(targetSlug?: string) {
    const mod = targetSlug ? MODULES.find((m) => m.slug === targetSlug) : currentModule
    if (!mod) return
    if (targetSlug) setActiveTab(targetSlug)
    const initial: Record<string, any> = {}
    const today = new Date().toISOString().slice(0, 10)
    for (const f of mod.fields) {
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

  function openEditForm(doc: any, targetSlug?: string) {
    const mod = targetSlug ? MODULES.find((m) => m.slug === targetSlug) : currentModule
    if (!mod) return
    if (targetSlug) setActiveTab(targetSlug)
    const initial: Record<string, any> = {}
    for (const f of mod.fields) {
      if (f.type === 'date' && doc[f.name]) initial[f.name] = String(doc[f.name]).slice(0, 10)
      else if (f.type === 'relation') initial[f.name] = typeof doc[f.name] === 'object' ? doc[f.name]?.id : doc[f.name] || ''
      else initial[f.name] = doc[f.name] ?? ''
    }
    setFormValues(initial)
    setEditingId(doc.id)
    setShowForm(true)
    setFeedback(null)
  }

  function handleFieldChange(fieldName: string, value: string) {
    if (currentModule?.slug === 'rent-payments' && fieldName === 'unit') {
      const selectedUnit = allData.units.find((u: any) => String(u.id) === String(value))
      setFormValues((prev) => ({ ...prev, unit: value, rentExpectedUGX: selectedUnit?.monthlyRentUGX ?? prev.rentExpectedUGX }))
      return
    }
    if (currentModule?.slug === 'tenants' && fieldName === 'leaseStatus' && value === 'vacated') {
      setFormValues((prev) => ({ ...prev, leaseStatus: value, moveOutDate: prev.moveOutDate || new Date().toISOString().slice(0, 10) }))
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
        const refNum = saved?.receiptNumber || saved?.ticketNumber
        setFeedback({
          type: 'ok',
          text: editingId ? 'Updated successfully.' : refNum ? `Saved! Reference #: ${refNum}` : 'Saved successfully.',
        })
        setShowForm(false)
        setEditingId(null)
        await refreshPortfolio()
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while saving.' })
    } finally {
      setSaving(false)
    }
  }
    if (!authChecked) {
    return <div style={{ padding: '40px', fontFamily: 'system-ui, sans-serif' }}>Loading Nungi-BuildIT ERP...</div>
  }

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: '410px', backgroundColor: '#1e293b', color: '#f8fafc', padding: '28px', borderRadius: '14px', boxShadow: '0 10px 30px rgba(0,0,0,0.35)', borderTop: '4px solid #d97706' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fbbf24', letterSpacing: '0.06em' }}>NUNGI-BUILDIT ERP</div>
          <h1 style={{ margin: '4px 0 6px 0', fontSize: '1.35rem' }}>Estate &amp; Arcade Command Center</h1>
          <p style={{ margin: '0 0 20px 0', fontSize: '0.86rem', color: '#94a3b8' }}>Sign in with your Landlord, Arcade Manager, or Caretaker account.</p>

          {authError && (
            <div style={{ backgroundColor: '#7f1d1d', color: '#fecaca', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '14px' }}>{authError}</div>
          )}

          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>Email Address</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', marginBottom: '14px', boxSizing: 'border-box' }} />

          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', marginBottom: '18px', boxSizing: 'border-box' }} />

          <button type="submit" disabled={loggingIn} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>
            {loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    )
  }

  if (user.role === 'admin') {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ width: '100%', maxWidth: '560px', backgroundColor: '#1e293b', borderRadius: '16px', padding: '32px', borderTop: '4px solid #f59e0b', boxShadow: '0 14px 35px rgba(0,0,0,0.4)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', letterSpacing: '0.08em' }}>NUNGI-BUILDIT PLATFORM ADMINISTRATION</div>
          <h1 style={{ margin: '6px 0 8px 0', fontSize: '1.5rem' }}>SaaS Subscriber Account Manager</h1>
          <p style={{ margin: '0 0 22px 0', fontSize: '0.9rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Signed in as <strong>{user.fullName}</strong>. Client property records, rent ledgers, and tenant balances are strictly isolated and private to each Landlord account.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
            <a href="/admin/collections/users" style={{ display: 'block', textAlign: 'center', padding: '14px 18px', borderRadius: '10px', backgroundColor: '#d97706', color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: '0.96rem' }}>
              Manage Landlord &amp; Caretaker Accounts →
            </a>
            <a href="/admin/collections/users/create" style={{ display: 'block', textAlign: 'center', padding: '12px 18px', borderRadius: '10px', backgroundColor: '#0f172a', color: '#fbbf24', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem', border: '1px solid #334155' }}>
              + Provision New Landlord / Caretaker Account
            </a>
          </div>

          {showPasswordModal && (
            <form onSubmit={handlePasswordChange} style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '16px', marginBottom: '18px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '10px', color: '#fbbf24' }}>Update Admin Password</div>
              {passwordMsg && (
                <div style={{ padding: '8px 10px', borderRadius: '6px', marginBottom: '10px', fontSize: '0.84rem', backgroundColor: passwordMsg.type === 'ok' ? '#14532d' : '#7f1d1d', color: '#fff' }}>
                  {passwordMsg.text}
                </div>
              )}
              <input type="password" required placeholder="New password (min 6 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #334155', backgroundColor: '#1e293b', color: '#fff', marginBottom: '8px', boxSizing: 'border-box' }} />
              <input type="password" required placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #334155', backgroundColor: '#1e293b', color: '#fff', marginBottom: '10px', boxSizing: 'border-box' }} />
              <button type="submit" disabled={updatingPassword} style={{ padding: '8px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                {updatingPassword ? 'Updating...' : 'Save Password'}
              </button>
            </form>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '16px' }}>
            <button type="button" onClick={() => { setShowPasswordModal(!showPasswordModal); setPasswordMsg(null) }} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #475569', backgroundColor: 'transparent', color: '#cbd5e1', fontSize: '0.84rem', cursor: 'pointer' }}>
              Change Admin Password
            </button>
            <button type="button" onClick={handleLogout} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #7f1d1d', backgroundColor: 'transparent', color: '#f87171', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    )
  }
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const occupiedDash = totalUnits > 0 ? (occupiedUnits / totalUnits) * circumference : 0
  const vacantDash = totalUnits > 0 ? (vacantUnits / totalUnits) * circumference : 0

  const propertyStats = allData.properties.map((prop) => {
    const pid = String(prop.id)
    const pCollected = allData.payments.filter((pay) => unitToPropertyMap[getId(pay.unit)] === pid).reduce((s, pay) => s + Number(pay.amountPaidUGX || 0), 0)
    const pArrears = allData.payments.filter((pay) => unitToPropertyMap[getId(pay.unit)] === pid).reduce((s, pay) => s + Number(pay.balanceDueUGX || 0), 0)
    return { id: pid, name: prop.propertyName, collected: pCollected, arrears: pArrears }
  })
  const maxPropVal = Math.max(1, ...propertyStats.map((p) => p.collected + p.arrears))

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>
      <aside style={{ width: '240px', backgroundColor: '#0f172a', color: '#f8fafc', display: 'flex', flexDirection: 'column', flexShrink: 0, borderRight: '1px solid #1e293b' }}>
        <div style={{ padding: '18px 16px 14px 16px', borderBottom: '1px solid #1e293b' }}>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#fbbf24' }}>NUNGI-BUILDIT ERP</div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '3px' }}>{user.companyOrEstateName || 'Estate Command Center'}</div>
        </div>

        <div style={{ padding: '12px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <button
            type="button"
            onClick={() => { setActiveTab('dashboard'); setShowForm(false) }}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '8px', border: 'none', backgroundColor: activeTab === 'dashboard' ? '#d97706' : 'transparent', color: activeTab === 'dashboard' ? '#fff' : '#cbd5e1', fontWeight: 700, fontSize: '0.88rem', textAlign: 'left', cursor: 'pointer' }}
          >
            <span>📊</span>
            <span>Executive Dashboard</span>
          </button>

          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', padding: '12px 12px 4px 12px' }}>
            Operations &amp; Ledgers
          </div>

          {MODULES.map((mod) => {
            const active = activeTab === mod.slug
            return (
              <button
                key={mod.slug}
                type="button"
                onClick={() => { setActiveTab(mod.slug); setShowForm(false); setFeedback(null) }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '8px', border: 'none', backgroundColor: active ? '#1e293b' : 'transparent', color: active ? '#fbbf24' : '#cbd5e1', fontWeight: active ? 700 : 500, fontSize: '0.86rem', textAlign: 'left', cursor: 'pointer' }}
              >
                <span>{mod.icon}</span>
                <span>{mod.shortLabel}</span>
              </button>
            )
          })}
        </div>
        <div style={{ padding: '14px', borderTop: '1px solid #1e293b', fontSize: '0.78rem', color: '#94a3b8' }}>
          <div style={{ fontWeight: 700, color: '#f8fafc' }}>{user.fullName}</div>
          <div style={{ marginBottom: '10px' }}>{ROLE_LABELS[user.role] || user.role}</div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" onClick={() => { setShowPasswordModal(!showPasswordModal); setPasswordMsg(null) }} style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #334155', backgroundColor: 'transparent', color: '#cbd5e1', fontSize: '0.74rem', cursor: 'pointer' }}>
              Password
            </button>
            <button type="button" onClick={handleLogout} style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #334155', backgroundColor: 'transparent', color: '#f87171', fontSize: '0.74rem', cursor: 'pointer' }}>
              Logout
            </button>
          </div>
        </div>
      </aside>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ backgroundColor: '#fff', padding: '12px 22px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            <select value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>
              <option value="all">🏢 All Properties ({allData.properties.length})</option>
              {allData.properties.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.propertyName}</option>
              ))}
            </select>

            <input type="text" placeholder="Search tenant, unit, ticket #..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', width: '210px' }} />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {user.role === 'admin' && (
              <a href="/admin" style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#fbbf24', textDecoration: 'none', fontSize: '0.82rem', fontWeight: 700 }}>
                Admin Panel →
              </a>
            )}
            <button type="button" onClick={() => openCreateForm('work-orders')} style={{ padding: '8px 13px', borderRadius: '8px', border: '1px solid #d97706', backgroundColor: '#fffbeb', color: '#b45309', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
              + Repair Ticket
            </button>
            <button type="button" onClick={() => openCreateForm('rent-payments')} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
              + Record Rent
            </button>
          </div>
        </header>

        <main style={{ padding: '22px', maxWidth: '1180px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
          {showPasswordModal && (
            <form onSubmit={handlePasswordChange} style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '18px', marginBottom: '20px', maxWidth: '420px' }}>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>Change Password</h3>
              {passwordMsg && (
                <div style={{ padding: '8px 10px', borderRadius: '6px', marginBottom: '10px', fontSize: '0.84rem', backgroundColor: passwordMsg.type === 'ok' ? '#dcfce7' : '#fee2e2', color: passwordMsg.type === 'ok' ? '#166534' : '#991b1b' }}>
                  {passwordMsg.text}
                </div>
              )}
              <input type="password" required placeholder="New password (min 6 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '10px', boxSizing: 'border-box' }} />
              <input type="password" required placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' }} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" disabled={updatingPassword} style={{ padding: '8px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {updatingPassword ? 'Updating...' : 'Update'}
                </button>
                <button type="button" onClick={() => setShowPasswordModal(false)} style={{ padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>
                  Close
                </button>
              </div>
            </form>
          )}

          {activeTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                <div onClick={() => setActiveTab('rent-payments')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '14px', padding: '18px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 800, padding: '4px 8px', borderRadius: '7px', fontSize: '0.82rem' }}>UGX</span>
                    <span style={{ color: '#475569', fontWeight: 800, fontSize: '1.1rem' }}>01</span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4ade80', marginTop: '12px' }}>UGX {Math.round(totalCollected).toLocaleString('en-US')}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '4px' }}>Rent Collected</div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>Every payment, every unit</div>
                </div>

                <div onClick={() => setActiveTab('expenses')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '14px', padding: '18px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 800, padding: '4px 8px', borderRadius: '7px', fontSize: '0.82rem' }}>NOI</span>
                    <span style={{ color: '#475569', fontWeight: 800, fontSize: '1.1rem' }}>02</span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: netLandlordIncome >= 0 ? '#fbbf24' : '#f87171', marginTop: '12px' }}>UGX {Math.round(netLandlordIncome).toLocaleString('en-US')}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '4px' }}>Net Operating Income</div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>Rent + Retained Damages - Expenses</div>
                </div>

                <div onClick={() => setActiveTab('rent-payments')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '14px', padding: '18px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 800, padding: '4px 8px', borderRadius: '7px', fontSize: '0.82rem' }}>DUE</span>
                    <span style={{ color: '#475569', fontWeight: 800, fontSize: '1.1rem' }}>03</span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f87171', marginTop: '12px' }}>UGX {Math.round(rentArrears + utilityArrears).toLocaleString('en-US')}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '4px' }}>Rent &amp; Utility Roll Balances</div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>Rent: {Math.round(rentArrears).toLocaleString('en-US')} • Yaka/Water: {Math.round(utilityArrears).toLocaleString('en-US')}</div>
                </div>

                <div onClick={() => setActiveTab('tenants')} style={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '14px', padding: '18px', cursor: 'pointer', borderBottom: '3px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 800, padding: '4px 8px', borderRadius: '7px', fontSize: '0.82rem' }}>TRUST</span>
                    <span style={{ color: '#475569', fontWeight: 800, fontSize: '1.1rem' }}>04</span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', marginTop: '12px' }}>UGX {Math.round(depositsHeldInTrust).toLocaleString('en-US')}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '4px' }}>Deposits Held &amp; URA/Expenses</div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>Recovered: {Math.round(recoveredMaintenanceFunds).toLocaleString('en-US')} • Tax/KCCA: {Math.round(taxAndRatesTotal).toLocaleString('en-US')}</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a', marginBottom: '12px' }}>Unit Occupancy &amp; Status Mix</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                    <svg width="104" height="104" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="12" />
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="#16a34a" strokeWidth="12" strokeDasharray={`${occupiedDash} ${circumference}`} transform="rotate(-90 50 50)" />
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="#f59e0b" strokeWidth="12" strokeDasharray={`${vacantDash} ${circumference}`} strokeDashoffset={-occupiedDash} transform="rotate(-90 50 50)" />
                      <text x="50" y="54" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">{occupancyRate}%</text>
                    </svg>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '0.84rem' }}>
                      <div><span style={{ color: '#16a34a', fontWeight: 800 }}>●</span> Occupied: <strong>{occupiedUnits}</strong></div>
                      <div><span style={{ color: '#f59e0b', fontWeight: 800 }}>●</span> Vacant: <strong>{vacantUnits}</strong></div>
                      <div><span style={{ color: '#94a3b8', fontWeight: 800 }}>●</span> Maintenance: <strong>{maintenanceUnits}</strong></div>
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a' }}>Work Orders &amp; Subcontractors</span>
                    <button type="button" onClick={() => setActiveTab('work-orders')} style={{ fontSize: '0.78rem', fontWeight: 700, color: '#d97706', background: 'none', border: 'none', cursor: 'pointer' }}>View All →</button>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                    <div style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#dc2626' }}>{urgentTickets}</div>
                      <div style={{ fontSize: '0.74rem', color: '#991b1b', fontWeight: 600 }}>Urgent</div>
                    </div>
                    <div style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#d97706' }}>{openTickets}</div>
                      <div style={{ fontSize: '0.74rem', color: '#92400e', fontWeight: 600 }}>Open</div>
                    </div>
                    <div style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#2563eb' }}>{inProgressTickets}</div>
                      <div style={{ fontSize: '0.74rem', color: '#1e40af', fontWeight: 600 }}>In Progress</div>
                    </div>
                  </div>
                  {filteredWorkOrders.filter((w) => w.status !== 'completed').slice(0, 2).map((wo) => (
                    <div key={wo.id} style={{ fontSize: '0.8rem', padding: '7px 10px', borderRadius: '7px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', marginTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span><strong>{wo.ticketNumber}</strong>: {wo.issueDescription}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: wo.priority === 'urgent' ? '#dc2626' : '#d97706' }}>{wo.priority}</span>
                    </div>
                  ))}
                </div>

                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a', marginBottom: '12px' }}>Rent Collected vs. Arrears</div>
                  {propertyStats.length === 0 ? (
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Add a property to view bars.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {propertyStats.slice(0, 4).map((ps) => {
                        const colPct = Math.round((ps.collected / maxPropVal) * 100)
                        const arrPct = Math.round((ps.arrears / maxPropVal) * 100)
                        return (
                          <div key={ps.id}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '3px' }}>
                              <strong style={{ color: '#1e293b' }}>{ps.name}</strong>
                              <span style={{ color: '#475569' }}>UGX {Math.round(ps.collected).toLocaleString('en-US')}</span>
                            </div>
                            <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '99px', overflow: 'hidden', display: 'flex' }}>
                              <div style={{ width: `${colPct}%`, backgroundColor: '#16a34a' }} />
                              <div style={{ width: `${arrPct}%`, backgroundColor: '#ef4444' }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {currentModule && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#d97706' }}>{currentModule.badge}</span>
                  <h2 style={{ margin: '2px 0 0 0', fontSize: '1.35rem', color: '#0f172a' }}>{currentModule.title}</h2>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => setShowColModal(!showColModal)} style={{ padding: '9px 13px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#334155', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
                    ⚙️ Columns
                  </button>
                  {getModuleRecords(currentModule.slug).length > 0 && (
                    <button type="button" onClick={exportCSV} style={{ padding: '9px 13px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#0f172a', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
                      Export CSV
                    </button>
                  )}
                  {!showForm && (
                    <button type="button" onClick={() => openCreateForm()} style={{ padding: '9px 15px', borderRadius: '8px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
                      + Add New Entry
                    </button>
                  )}
                </div>
              </div>

              {showColModal && (
                <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '16px', maxWidth: '460px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>Customize Table Columns</strong>
                    <button type="button" onClick={() => setShowColModal(false)} style={{ border: 'none', background: 'transparent', fontWeight: 700, cursor: 'pointer' }}>✕</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {currentModule.summaryCols.map((col) => {
                      const checked = getActiveCols(currentModule).some((c) => c.key === col.key)
                      return (
                        <label key={col.key} style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.84rem', cursor: 'pointer' }}>
                          <input type="checkbox" checked={checked} onChange={() => toggleColumn(currentModule.slug, col.key)} />
                          <span>{col.label}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}

              {feedback && (
                <div style={{ padding: '12px 14px', borderRadius: '8px', marginBottom: '16px', backgroundColor: feedback.type === 'ok' ? '#dcfce7' : '#fee2e2', color: feedback.type === 'ok' ? '#166534' : '#991b1b', fontSize: '0.88rem', fontWeight: 600 }}>
                  {feedback.text}
                </div>
              )}

              {showForm && (
                <form onSubmit={handleSave} style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '20px', marginBottom: '22px' }}>
                  <h3 style={{ margin: '0 0 14px 0', fontSize: '1.05rem', color: '#0f172a' }}>
                    {editingId ? `Update ${currentModule.title}` : `New ${currentModule.title}`}
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                    {currentModule.fields.map((field) => (
                      <div key={field.name} style={{ gridColumn: field.type === 'textarea' ? '1 / -1' : undefined }}>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '5px' }}>
                          {field.label} {field.required ? '*' : ''}
                        </label>

                        {field.readOnlyOnCreate && !editingId ? (
                          <input type="text" disabled value={field.placeholder || 'Auto-generated upon save'} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px dashed #94a3b8', backgroundColor: '#f1f5f9', color: '#475569', fontWeight: 600, boxSizing: 'border-box' }} />
                        ) : field.type === 'select' ? (
                          <select required={field.required} value={formValues[field.name] ?? ''} onChange={(e) => handleFieldChange(field.name, e.target.value)} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                            {field.options?.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        ) : field.type === 'relation' ? (
                          <select required={field.required} value={formValues[field.name] ?? ''} onChange={(e) => handleFieldChange(field.name, e.target.value)} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                            <option value="">-- Select --</option>
                            {getRelationList(field.relationTo!).map((rel: any) => (
                              <option key={rel.id} value={rel.id}>{rel[field.relationLabelKey || 'id']}</option>
                            ))}
                          </select>
                        ) : field.type === 'textarea' ? (
                          <textarea required={field.required} rows={2} value={formValues[field.name] ?? ''} onChange={(e) => handleFieldChange(field.name, e.target.value)} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                        ) : (
                          <input type={field.type} required={field.required} readOnly={field.readOnlyOnCreate && Boolean(editingId)} value={formValues[field.name] ?? ''} onChange={(e) => handleFieldChange(field.name, e.target.value)} style={{ width: '100%', padding: '9px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                        )}
                      </div>
                    ))}
                  </div>

                  {currentModule.slug === 'tenants' && (
                    <div style={{ marginTop: '16px', padding: '14px', borderRadius: '10px', backgroundColor: formValues.leaseStatus === 'vacated' ? '#fffbeb' : '#f0f9ff', border: `1px solid ${formValues.leaseStatus === 'vacated' ? '#f59e0b' : '#bae6fd'}` }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                        {formValues.leaseStatus === 'vacated' ? 'Move-Out Security Deposit & Damage Settlement Preview' : 'Active Lease Security Deposit Trust Status'}
                      </div>
                      {formValues.leaseStatus === 'vacated' ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.86rem' }}>
                          <div>Net Deposit Refundable: <strong style={{ color: '#16a34a' }}>UGX {Math.max(0, Number(formValues.securityDepositUGX || 0) - Number(formValues.damageDeductionsUGX || 0)).toLocaleString('en-US')}</strong></div>
                          <div>Retained Maintenance: <strong style={{ color: '#0369a1' }}>UGX {Math.min(Number(formValues.securityDepositUGX || 0), Number(formValues.damageDeductionsUGX || 0)).toLocaleString('en-US')}</strong></div>
                          <div>Extra Damage Owed: <strong style={{ color: '#dc2626' }}>UGX {Math.max(0, Number(formValues.damageDeductionsUGX || 0) - Number(formValues.securityDepositUGX || 0)).toLocaleString('en-US')}</strong></div>
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.85rem', color: '#0369a1' }}>
                          Full Security Deposit of <strong>UGX {Number(formValues.securityDepositUGX || 0).toLocaleString('en-US')}</strong> is held in trust while Active.
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
                    <button type="submit" disabled={saving} style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fbbf24', fontWeight: 700, cursor: 'pointer' }}>
                      {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit Entry'}
                    </button>
                    <button type="button" onClick={() => { setShowForm(false); setEditingId(null) }} style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
                {loadingData ? (
                  <div style={{ padding: '24px', color: '#64748b' }}>Loading records...</div>
                ) : getModuleRecords(currentModule.slug).length === 0 ? (
                  <div style={{ padding: '24px', color: '#64748b' }}>No matching records found in {currentModule.title}.</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                        {getActiveCols(currentModule).map((col) => (
                          <th key={col.key} style={{ padding: '12px 14px', color: '#334155', fontWeight: 700 }}>{col.label}</th>
                        ))}
                        <th style={{ padding: '12px 14px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getModuleRecords(currentModule.slug).map((doc) => (
                        <tr key={doc.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                          {getActiveCols(currentModule).map((col) => {
                            let val = doc[col.key]
                            if (col.relationKey && val && typeof val === 'object') val = val[col.relationKey]
                            else if (col.isUGX && val !== undefined && val !== null) val = `UGX ${Number(val).toLocaleString('en-US')}`
                            else if (col.key.toLowerCase().includes('date') && val) val = new Date(val).toLocaleDateString('en-GB')
                            return (
                              <td key={col.key} style={{ padding: '11px 14px', color: '#1e293b' }}>{val ?? '—'}</td>
                            )
                          })}
                          <td style={{ padding: '11px 14px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button type="button" onClick={() => openEditForm(doc)} style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #2563eb', backgroundColor: '#eff6ff', color: '#1d4ed8', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
                              Edit
                            </button>
                            {currentModule.slug === 'rent-payments' && (
                              <>
                                <button type="button" onClick={() => downloadRentReceiptPDF(doc)} style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #16a34a', backgroundColor: '#f0fdf4', color: '#15803d', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
                                  PDF Receipt
                                </button>
                                {Number(doc.balanceDueUGX || 0) > 0 && (
                                  <button type="button" onClick={() => sendWhatsAppReminder(doc)} style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #d97706', backgroundColor: '#fffbeb', color: '#b45309', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
                                    WhatsApp Arrears
                                  </button>
                                )}
                              </>
                            )}
                            {currentModule.slug === 'work-orders' && doc.status !== 'completed' && (
                              <button type="button" onClick={() => sendTechnicianWhatsApp(doc)} style={{ padding: '5px 11px', borderRadius: '6px', border: '1px solid #d97706', backgroundColor: '#fffbeb', color: '#b45309', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
                                Dispatch Tech
                              </button>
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
    </div>
  )
}
