import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig, type Access, type CollectionConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isSuperAdmin: Access = ({ req: { user } }) => user?.role === 'admin'

const tenantScopedRead: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  const ownerId = user.role === 'landlord' ? user.id : typeof user.landlordAccount === 'object' ? user.landlordAccount?.id : user.landlordAccount
  if (!ownerId) return false
  return { owner: { equals: ownerId } }
}

const tenantScopedWrite: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  if (!['landlord', 'manager'].includes(user.role)) return false
  const ownerId = user.role === 'landlord' ? user.id : typeof user.landlordAccount === 'object' ? user.landlordAccount?.id : user.landlordAccount
  if (!ownerId) return false
  return { owner: { equals: ownerId } }
}

const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'email', group: 'Platform Administration' },
  access: {
    admin: ({ req: { user } }) => user?.role === 'admin',
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'admin') return true
      return { id: { equals: user.id } }
    },
    create: isSuperAdmin,
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'admin') return true
      return { id: { equals: user.id } }
    },
    delete: isSuperAdmin,
  },
  fields: [
    { name: 'fullName', type: 'text', required: true },
    { name: 'phone', type: 'text' },
    { name: 'companyOrEstateName', type: 'text', label: 'Estate / Arcade / Company Name' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'admin',
      options: [
        { label: 'Platform Super Admin (Nungi-BuildIT)', value: 'admin' },
        { label: 'Landlord / Property Owner', value: 'landlord' },
        { label: 'Arcade Manager / Property Caretaker', value: 'manager' },
      ],
    },
    {
      name: 'landlordAccount',
      type: 'relationship',
      relationTo: 'users',
      label: 'Assigned Landlord Account (Required if Role = Manager / Caretaker)',
    },
    {
      name: 'subscriptionStatus',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active Subscription', value: 'active' },
        { label: 'Free Trial (14 Days)', value: 'trial' },
        { label: 'Suspended / Expired', value: 'suspended' },
      ],
    },
  ],
}

const Properties: CollectionConfig = {
  slug: 'properties',
  labels: { singular: 'Property / Arcade', plural: 'Properties & Arcades' },
  admin: { useAsTitle: 'propertyName', group: '1. Estates, Arcades & Units' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data || !req.user) return data
        if (!data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'propertyName', type: 'text', required: true, label: 'Building / Arcade Name' },
    {
      name: 'propertyType',
      type: 'select',
      required: true,
      defaultValue: 'arcade',
      options: [
        { label: 'Commercial Arcade / Shopping Plaza', value: 'arcade' },
        { label: 'Residential Apartments / Flats', value: 'apartments' },
        { label: 'Mixed-Use (Shops Ground + Apartments Top)', value: 'mixed' },
        { label: 'Warehouses / Stores / Yards', value: 'warehouses' },
      ],
    },
    { name: 'location', type: 'text', required: true, label: 'Location / Street (e.g. Kikuubo, Ntinda)' },
    { name: 'caretakerName', type: 'text' },
    { name: 'caretakerPhone', type: 'text' },
    { name: 'owner', type: 'relationship', relationTo: 'users', label: 'Landlord / Owner Account' },
  ],
}

const Units: CollectionConfig = {
  slug: 'units',
  labels: { singular: 'Shop / Apartment Unit', plural: 'Shops & Apartment Units' },
  admin: { useAsTitle: 'unitCode', group: '1. Estates, Arcades & Units' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data || !req.user) return data
        if (!data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'unitCode', type: 'text', required: true, label: 'Shop / Flat Number (e.g. Shop G-04, Apt 2B)' },
    { name: 'property', type: 'relationship', relationTo: 'properties', required: true },
    {
      name: 'unitType',
      type: 'select',
      required: true,
      defaultValue: 'arcade_shop',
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
    { name: 'floorLevel', type: 'text', defaultValue: 'Ground Floor' },
    { name: 'monthlyRentUGX', type: 'number', required: true, label: 'Monthly Rent Rate (UGX)' },
    { name: 'yakaMeterNumber', type: 'text', label: 'Yaka Electricity Meter # (Optional)' },
    { name: 'nwscMeterNumber', type: 'text', label: 'NWSC Water Meter # (Optional)' },
    {
      name: 'occupancyStatus',
      type: 'select',
      defaultValue: 'vacant',
      options: [
        { label: 'Vacant / Available', value: 'vacant' },
        { label: 'Occupied', value: 'occupied' },
        { label: 'Under Maintenance / Renovation', value: 'maintenance' },
      ],
    },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}
const Tenants: CollectionConfig = {
  slug: 'tenants',
  labels: { singular: 'Tenant & Lease', plural: 'Tenants & Leases' },
  admin: { useAsTitle: 'tenantName', group: '1. Estates, Arcades & Units' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc, req }) => {
        if (!data) return data
        if (req.user && !data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }

        // Auto-compute Move-Out Deposit Refund & Extra Damage Owed
        const deposit = Number(data.securityDepositUGX ?? originalDoc?.securityDepositUGX ?? 0)
        const deductions = Number(data.damageDeductionsUGX ?? originalDoc?.damageDeductionsUGX ?? 0)
        data.depositRefundedUGX = Math.max(0, deposit - deductions)
        data.extraDamageOwedUGX = Math.max(0, deductions - deposit)

        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const unitId = typeof doc.unit === 'object' ? doc.unit?.id : doc.unit
        if (!unitId) return doc
        const newStatus = doc.leaseStatus === 'active' ? 'occupied' : 'vacant'
        await req.payload.update({
          collection: 'units',
          id: unitId,
          data: { occupancyStatus: newStatus },
          req,
        })
        return doc
      },
    ],
  },
  fields: [
    { name: 'tenantName', type: 'text', required: true, label: 'Tenant Full Name / Business Name' },
    { name: 'tenantPhone', type: 'text', required: true, label: 'Phone / WhatsApp Number' },
    { name: 'ninOrTin', type: 'text', label: 'National ID (NIN) or URA TIN' },
    { name: 'unit', type: 'relationship', relationTo: 'units', required: true },
    { name: 'leaseStartDate', type: 'date', required: true },
    { name: 'leaseEndDate', type: 'date' },
    { name: 'securityDepositUGX', type: 'number', defaultValue: 0, label: 'Security Deposit Paid (UGX)' },
    {
      name: 'leaseStatus',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active Tenant', value: 'active' },
        { label: 'Vacated / Moved Out', value: 'vacated' },
      ],
    },
    { name: 'moveOutDate', type: 'date', label: 'Actual Move-Out Date' },
    {
      name: 'damageDeductionsUGX',
      type: 'number',
      defaultValue: 0,
      min: 0,
      label: 'Move-Out Damages & Cleaning Deductions (UGX)',
    },
    {
      name: 'damageNotes',
      type: 'text',
      label: 'Damage Inspection Notes (e.g., broken window UGX 80,000 + repainting UGX 120,000)',
    },
    {
      name: 'depositRefundedUGX',
      type: 'number',
      defaultValue: 0,
      label: 'Net Deposit Refundable (UGX — auto-calculated)',
      admin: { readOnly: true },
    },
    {
      name: 'extraDamageOwedUGX',
      type: 'number',
      defaultValue: 0,
      label: 'Extra Damage Owed by Tenant (UGX — auto-calculated)',
      admin: { readOnly: true },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const RentPayments: CollectionConfig = {
  slug: 'rent-payments',
  labels: { singular: 'Rent Payment / Receipt', plural: 'Rent Collections & Receipts' },
  admin: { useAsTitle: 'receiptNumber', group: '2. Rent Collections & Utilities' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data

        if (req.user && !data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }

        // Auto-generate sequential Receipt Number: NBI-RCT-YYYY-001 (resets every year)
        if (operation === 'create' && (!data.receiptNumber || String(data.receiptNumber).trim() === '')) {
          const yr = data.paymentDate
            ? new Date(data.paymentDate).getFullYear()
            : new Date().getFullYear()
          const prefix = `NBI-RCT-${yr}-`
          const existing = await req.payload.find({
            collection: 'rent-payments',
            where: { receiptNumber: { like: prefix } },
            limit: 3000,
            req,
          })
          let maxSeq = 0
          for (const doc of existing.docs) {
            const match = String(doc.receiptNumber || '').match(/(\d+)$/)
            if (match) {
              const n = parseInt(match[1], 10)
              if (n > maxSeq) maxSeq = n
            }
          }
          data.receiptNumber = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`
        }

        const expected = Number(data.rentExpectedUGX || 0)
        const paid = Number(data.amountPaidUGX || 0)
        data.balanceDueUGX = Math.max(0, expected - paid)

        if (expected > 0) {
          if (paid >= expected) data.paymentStatus = 'paid'
          else if (paid > 0) data.paymentStatus = 'partial'
          else data.paymentStatus = 'arrears'
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'receiptNumber',
      type: 'text',
      label: 'Receipt # (Auto-generated: NBI-RCT-2026-001)',
      admin: { readOnly: true },
    },
    { name: 'paymentDate', type: 'date', required: true },
    { name: 'billingPeriod', type: 'text', required: true, defaultValue: 'December 2026', label: 'Rent Month / Period' },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', required: true },
    { name: 'unit', type: 'relationship', relationTo: 'units', required: true },
    { name: 'rentExpectedUGX', type: 'number', required: true, label: 'Rent Due for Period (UGX)' },
    { name: 'amountPaidUGX', type: 'number', required: true, label: 'Amount Paid Now (UGX)' },
    {
      name: 'balanceDueUGX',
      type: 'number',
      label: 'Arrears / Balance Due (UGX — auto-calculated)',
      admin: { readOnly: true },
    },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      defaultValue: 'mtn_momo',
      options: [
        { label: 'MTN Mobile Money', value: 'mtn_momo' },
        { label: 'Airtel Money', value: 'airtel_money' },
        { label: 'Bank Deposit / Transfer', value: 'bank' },
        { label: 'Cash at Caretaker Office', value: 'cash' },
      ],
    },
    { name: 'transactionRef', type: 'text', label: 'MoMo / Bank Transaction ID' },
    {
      name: 'paymentStatus',
      type: 'select',
      defaultValue: 'paid',
      options: [
        { label: 'Paid in Full', value: 'paid' },
        { label: 'Partial Installment', value: 'partial' },
        { label: 'Unpaid / Arrears', value: 'arrears' },
      ],
    },
    { name: 'notes', type: 'textarea' },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}
const Utilities: CollectionConfig = {
  slug: 'utilities',
  labels: { singular: 'Yaka / Water Bill', plural: 'Yaka & NWSC Utilities' },
  admin: { useAsTitle: 'billingMonth', group: '2. Rent Collections & Utilities' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data) return data
        if (req.user && !data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }
        const billed = Number(data.amountBilledUGX || 0)
        const paid = Number(data.amountPaidUGX || 0)
        data.utilityArrearsUGX = Math.max(0, billed - paid)
        return data
      },
    ],
  },
  fields: [
    { name: 'billingDate', type: 'date', required: true },
    { name: 'billingMonth', type: 'text', required: true, defaultValue: 'December 2026' },
    { name: 'unit', type: 'relationship', relationTo: 'units', required: true },
    {
      name: 'utilityType',
      type: 'select',
      required: true,
      defaultValue: 'yaka',
      options: [
        { label: 'Electricity (Yaka / UEDCL)', value: 'yaka' },
        { label: 'Water (NWSC)', value: 'nwsc' },
        { label: 'Security & Garbage Fee', value: 'security_garbage' },
      ],
    },
    { name: 'amountBilledUGX', type: 'number', required: true, label: 'Bill Share (UGX)' },
    { name: 'amountPaidUGX', type: 'number', required: true, defaultValue: 0, label: 'Amount Paid (UGX)' },
    {
      name: 'utilityArrearsUGX',
      type: 'number',
      label: 'Utility Arrears Due (UGX — auto-calculated)',
      admin: { readOnly: true },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const BuildingExpenses: CollectionConfig = {
  slug: 'expenses',
  labels: { singular: 'Building Expense', plural: 'Caretaker & Building Expenses' },
  admin: { useAsTitle: 'description', group: '3. Maintenance & Landlord Accounts' },
  access: {
    read: tenantScopedRead,
    create: tenantScopedWrite,
    update: tenantScopedWrite,
    delete: isSuperAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data) return data
        if (req.user && !data.owner) {
          data.owner =
            req.user.role === 'landlord'
              ? req.user.id
              : typeof req.user.landlordAccount === 'object'
                ? req.user.landlordAccount?.id
                : req.user.landlordAccount || req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'expenseDate', type: 'date', required: true },
    { name: 'property', type: 'relationship', relationTo: 'properties', required: true },
    {
      name: 'category',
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
    { name: 'description', type: 'text', required: true },
    { name: 'paidTo', type: 'text', required: true },
    { name: 'amountUGX', type: 'number', required: true, label: 'Amount Paid (UGX)' },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || 'nungi-buildit-erp-secret-key',
  db: postgresAdapter({
    push: true,
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  editor: lexicalEditor(),
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: '— Nungi-BuildIT ERP',
    },
  },
  collections: [
    Users,
    Properties,
    Units,
    Tenants,
    RentPayments,
    Utilities,
    BuildingExpenses,
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
