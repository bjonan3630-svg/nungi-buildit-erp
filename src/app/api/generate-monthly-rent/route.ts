import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(req: Request) {
  try {
    const payload = await getPayload({ config })
    const headers = await getHeaders()
    const { user } = await payload.auth({ headers })

    if (!user || user.role !== 'landlord') {
      return NextResponse.json({ error: 'Only Landlords can run monthly rent billing.' }, { status: 403 })
    }

    const { billingPeriod, billingDate, propertyId } = await req.json()
    if (!billingPeriod || !String(billingPeriod).trim()) {
      return NextResponse.json({ error: 'Please enter a billing period (e.g., January 2027).' }, { status: 400 })
    }

    const periodClean = String(billingPeriod).trim()
    const dateClean = billingDate || new Date().toISOString().slice(0, 10)

    const [leasesRes, unitsRes, existingPaymentsRes] = await Promise.all([
      payload.find({
        collection: 'tenants',
        where: { leaseStatus: { equals: 'active' } },
        limit: 2000,
        user,
        overrideAccess: false,
      }),
      payload.find({
        collection: 'units',
        limit: 2000,
        user,
        overrideAccess: false,
      }),
      payload.find({
        collection: 'rent-payments',
        where: { billingPeriod: { equals: periodClean } },
        limit: 3000,
        user,
        overrideAccess: false,
      }),
    ])

    const unitMap = new Map<string, any>()
    for (const u of unitsRes.docs) unitMap.set(String(u.id), u)

    const alreadyBilledKeys = new Set<string>()
    for (const p of existingPaymentsRes.docs) {
      const tid = typeof p.tenant === 'object' ? p.tenant?.id : p.tenant
      const uid = typeof p.unit === 'object' ? p.unit?.id : p.unit
      if (tid && uid) alreadyBilledKeys.add(`${tid}-${uid}`)
    }

    let createdCount = 0
    let skippedCount = 0
    let totalBilledUGX = 0

    for (const lease of leasesRes.docs) {
      const unitId = typeof lease.unit === 'object' ? lease.unit?.id : lease.unit
      const unit = unitMap.get(String(unitId))
      if (!unit) continue

      const unitPropId = typeof unit.property === 'object' ? unit.property?.id : unit.property
      if (propertyId && propertyId !== 'all' && String(unitPropId) !== String(propertyId)) {
        continue
      }

      const key = `${lease.id}-${unit.id}`
      if (alreadyBilledKeys.has(key)) {
        skippedCount++
        continue
      }

      const rentDue = Number(unit.monthlyRentUGX || 0)
      if (rentDue <= 0) continue

      await payload.create({
        collection: 'rent-payments',
        data: {
          paymentDate: dateClean,
          billingPeriod: periodClean,
          tenant: lease.id,
          unit: unit.id,
          rentExpectedUGX: rentDue,
          amountPaidUGX: 0,
          paymentMethod: 'mtn_momo',
          paymentStatus: 'arrears',
          notes: `Auto-generated monthly rent bill for ${periodClean}`,
          owner: user.id,
        },
        user,
        overrideAccess: false,
      })

      createdCount++
      totalBilledUGX += rentDue
      alreadyBilledKeys.add(key)
    }

    return NextResponse.json({
      ok: true,
      createdCount,
      skippedCount,
      totalBilledUGX,
      message:
        createdCount > 0
          ? `Generated ${createdCount} rent bill(s) totaling UGX ${totalBilledUGX.toLocaleString('en-US')} for ${periodClean}${skippedCount > 0 ? ` (${skippedCount} already billed skipped)` : ''}.`
          : `All active occupants are already billed for ${periodClean} (${skippedCount} skipped).`,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to generate monthly bills.' }, { status: 500 })
  }
}
