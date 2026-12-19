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
  isOwnerFallback?: boolean
}

export type ModuleDef = {
  slug: string
  title: string
  shortLabel: string
  icon: string
  statusField?: string
  summaryCols: ColDef[]
  fields: FieldDef[]
}

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Platform Super Admin',
  landlord: 'Landlord / Property Owner',
  manager: 'Arcade Manager / Caretaker',
}

export const VALUE_LABELS: Record<string, string> = {
  arcade_shop: 'Arcade Shop',
  standalone: 'Standalone',
  store: 'Store / Warehouse',
  '1br_apt': '1-Bedroom Apt',
  '2br_apt': '2-Bedroom Apt',
  '3br_apt': '3-Bedroom Apt',
  studio: 'Studio',
  office: 'Office Suite',
  arcade: 'Commercial Arcade',
  apartments: 'Apartments / Standalone',
  mixed: 'Mixed-Use',
  warehouses: 'Warehouses',
  active: 'Occupant',
  vacated: 'Left Premises',
  vacant: 'Vacant',
  occupied: 'Occupied',
  maintenance: 'Maintenance',
  paid: 'Paid in Full',
  partial: 'Partial',
  arrears: 'Arrears',
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  urgent: 'Urgent',
  high: 'High',
  normal: 'Normal',
  yaka: 'Yaka (UEDCL)',
  nwsc: 'NWSC Water',
  security_garbage: 'Security & Garbage',
  repairs: 'Repairs & Maintenance',
  security_cleaning: 'Security & Cleaning',
  common_utilities: 'Common Utilities',
  caretaker_admin: 'Caretaker Admin',
}

export const CORE_MODULES: ModuleDef[] = [
  {
    slug: 'rent-payments',
    title: 'Rent Collections & Receipts',
    shortLabel: 'Rent & Receipts',
    icon: '💳',
    statusField: 'paymentStatus',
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
      { name: 'billingPeriod', label: 'Rent Period', type: 'text', required: true, placeholder: 'e.g., December 2026' },
      { name: 'tenant', label: 'Tenant', type: 'relation', relationTo: 'tenants', relationLabelKey: 'tenantName', required: true },
      { name: 'unit', label: 'Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
      { name: 'rentExpectedUGX', label: 'Rent Due (UGX)', type: 'number', required: true, placeholder: 'e.g., 1,500,000' },
      { name: 'amountPaidUGX', label: 'Amount Paid Now (UGX)', type: 'number', required: true, placeholder: 'e.g., 1,500,000' },
      {
        name: 'paymentMethod',
        label: 'Payment Method',
        type: 'select',
        required: true,
        options: [
          { label: 'MTN Mobile Money', value: 'mtn_momo' },
          { label: 'Airtel Money', value: 'airtel_money' },
          { label: 'Bank Deposit', value: 'bank' },
          { label: 'Cash', value: 'cash' },
        ],
      },
      { name: 'transactionRef', label: 'Transaction ID', type: 'text', placeholder: 'e.g., MP261219.1422.A9812' },
    ],
  },
  {
    slug: 'tenants',
    title: 'Leases & Occupancy Agreements',
    shortLabel: 'Leases',
    icon: '👥',
    statusField: 'leaseStatus',
    summaryCols: [
      { key: 'tenantName', label: 'Client Name' },
      { key: 'tenantPhone', label: 'Phone / WhatsApp' },
      { key: 'unit', label: 'Unit', relationKey: 'unitCode' },
      { key: 'securityDepositUGX', label: 'Deposit (UGX)', isUGX: true },
      { key: 'damageDeductionsUGX', label: 'Damages (UGX)', isUGX: true },
      { key: 'leaseStatus', label: 'Status' },
    ],
    fields: [
      { name: 'tenantName', label: 'Client / Business Name', type: 'text', required: true, placeholder: 'e.g., Grace Namukasa / Kampala Traders' },
      { name: 'tenantPhone', label: 'Phone / WhatsApp', type: 'text', required: true, placeholder: 'e.g., 256772123456' },
      { name: 'ninOrTin', label: 'NIN / URA TIN', type: 'text', placeholder: 'e.g., CM90012345ABCD' },
      { name: 'unit', label: 'Assigned Unit', type: 'relation', relationTo: 'units', relationLabelKey: 'unitCode', required: true },
      { name: 'leaseStartDate', label: 'Lease Start Date', type: 'date', required: true },
      { name: 'securityDepositUGX', label: 'Security Deposit (UGX)', type: 'number', placeholder: 'e.g., 1,500,000' },
      {
        name: 'leaseStatus',
        label: 'Occupancy Status',
        type: 'select',
        options: [
          { label: 'Occupant (Active Lease)', value: 'active' },
          { label: 'Left Premises (Vacated)', value: 'vacated' },
        ],
      },
      { name: 'moveOutDate', label: 'Move-Out Date', type: 'date' },
      { name: 'damageDeductionsUGX', label: 'Damage Deductions (UGX)', type: 'number', placeholder: 'e.g., 150,000' },
      { name: 'damageNotes', label: 'Damage Inspection Notes', type: 'text', placeholder: 'e.g., Repainting & lock replacement' },
    ],
  },
]
