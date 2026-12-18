export type FieldDef = {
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

export type ColDef = {
  key: string
  label: string
  isUGX?: boolean
  relationKey?: string
  defaultHidden?: boolean
}

export type ModuleDef = {
  slug: string
  title: string
  shortLabel: string
  icon: string
  summaryCols: ColDef[]
  fields: FieldDef[]
}

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Platform Super Admin',
  landlord: 'Landlord / Property Owner',
  manager: 'Arcade Manager / Caretaker',
}

export const CORE_MODULES: ModuleDef[] = [
  {
    slug: 'rent-payments',
    title: 'Rent Collections & Receipts',
    shortLabel: 'Rent & Receipts',
    icon: '💳',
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
      { name: 'receiptNumber', label: 'Receipt #', type: 'text', readOnlyOnCreate: true, placeholder: 'Auto: NBI-RCT-2026-001' },
      { name: 'paymentDate', label: 'Payment Date', type: 'date', required: true },
      { name: 'billingPeriod', label: 'Rent Period', type: 'text', required: true },
      { name: 'tenant', label: 'Tenant', type: 'relation', relationTo: 'tenants', relationLabelKey: 'tenantName', required: true },
      { name: 'unit', label: 'Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
      { name: 'rentExpectedUGX', label: 'Rent Due (UGX)', type: 'number', required: true },
      { name: 'amountPaidUGX', label: 'Paid Now (UGX)', type: 'number', required: true },
      {
        name: 'paymentMethod',
        label: 'Method',
        type: 'select',
        required: true,
        options: [
          { label: 'MTN MoMo', value: 'mtn_momo' },
          { label: 'Airtel Money', value: 'airtel_money' },
          { label: 'Bank', value: 'bank' },
          { label: 'Cash', value: 'cash' },
        ],
      },
      { name: 'transactionRef', label: 'Transaction ID', type: 'text' },
    ],
  },
  {
    slug: 'tenants',
    title: 'Tenants & Leases',
    shortLabel: 'Tenants & Leases',
    icon: '👥',
    summaryCols: [
      { key: 'tenantName', label: 'Tenant' },
      { key: 'tenantPhone', label: 'Phone' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'securityDepositUGX', label: 'Deposit (UGX)', isUGX: true },
      { key: 'damageDeductionsUGX', label: 'Damages (UGX)', isUGX: true },
      { key: 'depositRefundedUGX', label: 'Refundable (UGX)', isUGX: true },
      { key: 'leaseStatus', label: 'Status' },
    ],
    fields: [
      { name: 'tenantName', label: 'Tenant Name', type: 'text', required: true },
      { name: 'tenantPhone', label: 'Phone / WhatsApp', type: 'text', required: true },
      { name: 'ninOrTin', label: 'NIN / URA TIN', type: 'text' },
      { name: 'unit', label: 'Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
      { name: 'leaseStartDate', label: 'Start Date', type: 'date', required: true },
      { name: 'securityDepositUGX', label: 'Deposit Paid (UGX)', type: 'number' },
      {
        name: 'leaseStatus',
        label: 'Status',
        type: 'select',
        options: [
          { label: 'Active', value: 'active' },
          { label: 'Vacated', value: 'vacated' },
        ],
      },
      { name: 'moveOutDate', label: 'Move-Out Date', type: 'date' },
      { name: 'damageDeductionsUGX', label: 'Damage Deductions (UGX)', type: 'number' },
      { name: 'damageNotes', label: 'Damage Notes', type: 'text' },
    ],
  },
]
