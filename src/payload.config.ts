import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig, type Access, type CollectionConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isSuperAdmin: Access = ({ req: { user } }) => user?.role === 'admin'

const getOwnerId = (user: any) =>
  user?.role === 'landlord'
    ? user.id
    : typeof user?.landlordAccount === 'object'
      ? user?.landlordAccount?.id
      : user?.landlordAccount

const tenantScopedRead: Access = ({ req: { user } }) => {
  if (!user || !['landlord', 'manager'].includes(user.role)) return false
  const ownerId = getOwnerId(user)
  if (!ownerId) return false
  return {
    or: [
      { owner: { equals: ownerId } },
      { owner: { equals: null } },
    ],
  }
}

const landlordOnlyWrite: Access = ({ req: { user } }) => {
  if (!user || user.role !== 'landlord') return false
  return true
}

const leaseWriteAccess: Access = ({ req: { user } }) => {
  if (!user || !['landlord', 'manager'].includes(user.role)) return false
  const ownerId = getOwnerId(user)
  return ownerId ? { owner: { equals: ownerId } } : false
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
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create' || doc.role === 'admin' || doc.emailVerified) return doc

        const code = String(Math.floor(100000 + Math.random() * 900000))
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

        await req.payload.update({
          collection: 'users',
          id: doc.id,
          data: { otpCode: code, otpExpiresAt: expiresAt, emailVerified: false },
          overrideAccess: true,
          req,
        })

          if (process.env.BREVO_API_KEY && process.env.GMAIL_USER) {
            const brevoEndpoint = 'https://' + 'api.' + 'brevo.com' + '/v3/smtp/email'
            fetch('https://brevo.com', {
            method: 'POST',
            headers: {
              'api-key': process.env.BREVO_API_KEY,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              sender: { name: 'Nungi-BuildIT ERP', email: process.env.GMAIL_USER },
              to: [{ email: doc.email, name: doc.fullName }],
              subject: `${code} is your Nungi-BuildIT ERP verification code`,
              htmlContent: `<p>Hello <strong>${doc.fullName}</strong>,</p><p>Your Nungi-BuildIT ERP verification OTP is:</p><h2 style="letter-spacing:4px;color:#0f172a;">${code}</h2><p>This code expires in 15 minutes.</p>`,
            }),
          }).catch((err) => console.error('Brevo OTP error:', err?.message))
        }

        return doc
      },
    ],
  },
  fields: [
    { name: 'fullName', type: 'text', required: true },
    { name: 'phone', type: 'text' },
    { name: 'companyOrEstateName', type: 'text', label: 'Estate / Arcade / Company Name' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'landlord',
      options: [
        { label: 'Platform Super Admin', value: 'admin' },
        { label: 'Landlord / Property Owner', value: 'landlord' },
        { label: 'Property Manager', value: 'property_manager' },
        { label: 'Arcade Manager / Property Caretaker', value: 'manager' },
      ],
    },
    { name: 'landlordAccount', type: 'relationship', relationTo: 'users' },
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
    { name: 'emailVerified', type: 'checkbox', defaultValue: false },
    { name: 'otpCode', type: 'text', admin: { condition: () => false } },
    { name: 'otpExpiresAt', type: 'date', admin: { condition: () => false } },
  ],
}

const Properties: CollectionConfig = {
  slug: 'properties',
  admin: { hidden: true },
  lockDocuments: false,

  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (data && req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        return data
      },
    ],
  },
  fields: [
    { name: 'propertyName', type: 'text', required: true },
    { name: 'propertyOwnerName', type: 'text' },
    {
      name: 'propertyType',
      type: 'select',
      required: true,
      defaultValue: 'arcade',
      options: [
        { label: 'Commercial Arcade', value: 'arcade' },
        { label: 'Residential Apartments', value: 'apartments' },
        { label: 'Mixed-Use', value: 'mixed' },
        { label: 'Warehouses', value: 'warehouses' },
      ],
    },
    { name: 'location', type: 'text', required: true },
    { name: 'caretakerName', type: 'text' },
    { name: 'caretakerPhone', type: 'text' },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}
const Units: CollectionConfig = {
  slug: 'units',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (data && req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        return data
      },
    ],
  },
  fields: [
    { name: 'unitCode', type: 'text', required: true },
    { name: 'property', type: 'relationship', relationTo: 'properties', required: true },
    {
      name: 'unitType',
      type: 'select',
      required: true,
      defaultValue: 'arcade_shop',
      options: [
        { label: 'Arcade Shop', value: 'arcade_shop' },
        { label: 'Standalone House / Building', value: 'standalone' },
        { label: 'Store', value: 'store' },
        { label: '1-Bedroom Apartment', value: '1br_apt' },
        { label: '2-Bedroom Apartment', value: '2br_apt' },
        { label: '3-Bedroom Apartment', value: '3br_apt' },
        { label: 'Studio', value: 'studio' },
        { label: 'Office Suite', value: 'office' },
      ],
    },
    { name: 'floorLevel', type: 'text', defaultValue: 'Ground Floor' },
    { name: 'monthlyRentUGX', type: 'number', required: true },
    { name: 'yakaMeterNumber', type: 'text' },
    { name: 'nwscMeterNumber', type: 'text' },
    {
      name: 'occupancyStatus',
      type: 'select',
      defaultValue: 'vacant',
      options: [
        { label: 'Vacant', value: 'vacant' },
        { label: 'Occupied', value: 'occupied' },
        { label: 'Maintenance', value: 'maintenance' },
      ],
    },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const Tenants: CollectionConfig = {
  slug: 'tenants',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: leaseWriteAccess,
    update: leaseWriteAccess,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc, req }) => {
        if (!data) return data
        if (req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        const deposit = Number(data.securityDepositUGX ?? originalDoc?.securityDepositUGX ?? 0)
        const deductions = Number(data.damageDeductionsUGX ?? originalDoc?.damageDeductionsUGX ?? 0)
        data.depositRefundedUGX = Math.max(0, deposit - deductions)
        data.extraDamageOwedUGX = Math.max(0, deductions - deposit)
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const linkedPayments = await req.payload.find({
          collection: 'rent-payments',
          where: { tenant: { equals: id } },
          limit: 1000,
          overrideAccess: true,
          req,
        })
        for (const pay of linkedPayments.docs) {
          await req.payload.delete({
            collection: 'rent-payments',
            id: pay.id,
            overrideAccess: true,
            req,
          })
        }
        const tenantDoc = await req.payload.findByID({
          collection: 'tenants',
          id,
          overrideAccess: true,
          req,
        })
        const unitId = typeof tenantDoc?.unit === 'object' ? tenantDoc?.unit?.id : tenantDoc?.unit
        if (unitId) {
          await req.payload.update({
            collection: 'units',
            id: unitId,
            data: { occupancyStatus: 'vacant' },
            overrideAccess: true,
            req,
          })
        }
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const unitId = typeof doc.unit === 'object' ? doc.unit?.id : doc.unit
        if (!unitId) return doc
        const newStatus = doc.leaseStatus === 'active' ? 'occupied' : 'vacant'
        await req.payload.update({ collection: 'units', id: unitId, data: { occupancyStatus: newStatus }, req })
        return doc
      },
    ],
  },
  fields: [
    { name: 'tenantName', type: 'text', required: true },
    { name: 'tenantPhone', type: 'text', required: true },
    { name: 'ninOrTin', type: 'text' },
    { name: 'unit', type: 'relationship', relationTo: 'units', required: true },
    { name: 'leaseStartDate', type: 'date', required: true },
    { name: 'leaseEndDate', type: 'date' },
    { name: 'securityDepositUGX', type: 'number', defaultValue: 0 },
    {
      name: 'leaseStatus',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active Tenant', value: 'active' },
        { label: 'Vacated / Moved Out', value: 'vacated' },
      ],
    },
    { name: 'moveOutDate', type: 'date' },
    { name: 'damageDeductionsUGX', type: 'number', defaultValue: 0, min: 0 },
    { name: 'damageNotes', type: 'text' },
    { name: 'depositRefundedUGX', type: 'number', defaultValue: 0, admin: { readOnly: true } },
    { name: 'extraDamageOwedUGX', type: 'number', defaultValue: 0, admin: { readOnly: true } },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const RentPayments: CollectionConfig = {
  slug: 'rent-payments',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data
        if (req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        if (operation === 'create' && (!data.receiptNumber || String(data.receiptNumber).trim() === '')) {
          const yr = data.paymentDate ? new Date(data.paymentDate).getFullYear() : new Date().getFullYear()
          const prefix = `NBI-RCT-${yr}-`
          const existing = await req.payload.find({ collection: 'rent-payments', where: { receiptNumber: { like: prefix } }, limit: 3000, req })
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
          data.paymentStatus = paid >= expected ? 'paid' : paid > 0 ? 'partial' : 'arrears'
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'receiptNumber', type: 'text', admin: { readOnly: true } },
    { name: 'paymentDate', type: 'date', required: true },
    { name: 'billingPeriod', type: 'text', required: true, defaultValue: 'December 2026' },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', required: true },
    { name: 'unit', type: 'relationship', relationTo: 'units', required: true },
    { name: 'rentExpectedUGX', type: 'number', required: true },
    { name: 'amountPaidUGX', type: 'number', required: true },
    { name: 'balanceDueUGX', type: 'number', admin: { readOnly: true } },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      defaultValue: 'mtn_momo',
      options: [
        { label: 'MTN Mobile Money', value: 'mtn_momo' },
        { label: 'Airtel Money', value: 'airtel_money' },
        { label: 'Bank Deposit', value: 'bank' },
        { label: 'Cash', value: 'cash' },
      ],
    },
    { name: 'transactionRef', type: 'text' },
    {
      name: 'paymentStatus',
      type: 'select',
      defaultValue: 'paid',
      options: [
        { label: 'Paid in Full', value: 'paid' },
        { label: 'Partial', value: 'partial' },
        { label: 'Arrears', value: 'arrears' },
      ],
    },
    { name: 'notes', type: 'textarea' },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}
const Utilities: CollectionConfig = {
  slug: 'utilities',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!data) return data
        if (req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        data.utilityArrearsUGX = Math.max(0, Number(data.amountBilledUGX || 0) - Number(data.amountPaidUGX || 0))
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
        { label: 'Yaka', value: 'yaka' },
        { label: 'NWSC', value: 'nwsc' },
        { label: 'Security & Garbage', value: 'security_garbage' },
      ],
    },
    { name: 'amountBilledUGX', type: 'number', required: true },
    { name: 'amountPaidUGX', type: 'number', required: true, defaultValue: 0 },
    { name: 'utilityArrearsUGX', type: 'number', admin: { readOnly: true } },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const BuildingExpenses: CollectionConfig = {
  slug: 'expenses',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (data && req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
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
        { label: 'Repairs & Maintenance', value: 'repairs' },
        { label: 'Security & Cleaning', value: 'security_cleaning' },
        { label: 'Common Utilities', value: 'common_utilities' },
        { label: 'KCCA & URA Tax', value: 'taxes_kcca' },
        { label: 'Caretaker Admin', value: 'caretaker_admin' },
      ],
    },
    { name: 'description', type: 'text', required: true },
    { name: 'paidTo', type: 'text', required: true },
    { name: 'amountUGX', type: 'number', required: true },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

const WorkOrders: CollectionConfig = {
  slug: 'work-orders',
  admin: { hidden: true },
  access: {
    read: tenantScopedRead,
    create: landlordOnlyWrite,
    update: landlordOnlyWrite,
    delete: landlordOnlyWrite,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data
        if (req.user && !data.owner) data.owner = getOwnerId(req.user) || req.user.id
        if (operation === 'create' && (!data.ticketNumber || String(data.ticketNumber).trim() === '')) {
          const yr = data.reportedDate ? new Date(data.reportedDate).getFullYear() : new Date().getFullYear()
          const prefix = `NBI-WO-${yr}-`
          const existing = await req.payload.find({ collection: 'work-orders', where: { ticketNumber: { like: prefix } }, limit: 3000, req })
          let maxSeq = 0
          for (const doc of existing.docs) {
            const match = String(doc.ticketNumber || '').match(/(\d+)$/)
            if (match) {
              const n = parseInt(match[1], 10)
              if (n > maxSeq) maxSeq = n
            }
          }
          data.ticketNumber = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const actualCost = Number(doc.actualCostUGX || 0)
        const propertyId = typeof doc.property === 'object' ? doc.property?.id : doc.property
        const ownerId = typeof doc.owner === 'object' ? doc.owner?.id : doc.owner
        if (doc.status === 'completed' && actualCost > 0 && !doc.expenseLogged && propertyId) {
          await req.payload.create({
            collection: 'expenses',
            data: {
              expenseDate: new Date().toISOString(),
              property: propertyId,
              category: 'repairs',
              description: `[${doc.ticketNumber || 'Work Order'}] ${doc.issueDescription}`,
              paidTo: doc.assignedTechnician || 'Maintenance Technician',
              amountUGX: actualCost,
              ...(ownerId ? { owner: ownerId } : {}),
            },
            req,
          })
          await req.payload.update({ collection: 'work-orders', id: doc.id, data: { expenseLogged: true }, req })
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'ticketNumber', type: 'text', admin: { readOnly: true } },
    { name: 'reportedDate', type: 'date', required: true },
    { name: 'property', type: 'relationship', relationTo: 'properties', required: true },
    { name: 'unit', type: 'relationship', relationTo: 'units' },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'plumbing_electrical',
      options: [
        { label: 'Plumbing & Water Leaks', value: 'plumbing_electrical' },
        { label: 'Electrical', value: 'electrical' },
        { label: 'Carpentry & Painting', value: 'carpentry_painting' },
        { label: 'Structural', value: 'structural' },
        { label: 'Cleaning & Pest', value: 'cleaning_pest' },
      ],
    },
    {
      name: 'priority',
      type: 'select',
      required: true,
      defaultValue: 'normal',
      options: [
        { label: 'Urgent', value: 'urgent' },
        { label: 'High', value: 'high' },
        { label: 'Normal', value: 'normal' },
      ],
    },
    { name: 'issueDescription', type: 'text', required: true },
    { name: 'assignedTechnician', type: 'text' },
    { name: 'technicianPhone', type: 'text' },
    { name: 'estimatedCostUGX', type: 'number', defaultValue: 0 },
    { name: 'actualCostUGX', type: 'number', defaultValue: 0 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      options: [
        { label: 'Open', value: 'open' },
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Completed', value: 'completed' },
      ],
    },
    { name: 'expenseLogged', type: 'checkbox', defaultValue: false, admin: { readOnly: true } },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
  ],
}

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || 'nungi-buildit-erp-secret-key',
  db: postgresAdapter({ push: true, pool: { connectionString: process.env.DATABASE_URL || '' } }),
  editor: lexicalEditor(),
  admin: { user: Users.slug, meta: { titleSuffix: '— Nungi-BuildIT Account Admin' } },
  collections: [Users, Properties, Units, Tenants, RentPayments, Utilities, BuildingExpenses, WorkOrders],
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})
