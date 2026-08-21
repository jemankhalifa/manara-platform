/**
 * Seed Ares tenant global subscription plans (consultation programs).
 * Idempotent: updates existing rows tagged with __consultation_program__:<id>.
 *
 * Usage: npx tsx scripts/seed-ares-consultation-plans.ts
 */
import { PrismaClient } from "@prisma/client"
import {
  ARES_CONSULTATION_PROGRAMS,
  type ConsultationProgramId,
} from "../../lib/ares-consultation-programs"

const prisma = new PrismaClient()
const PREFIX = "__i18n__:"
const PROGRAM_TAG = "__consultation_program__:"

function serializeLocalized(arRaw: string, enRaw: string): string {
  const ar = arRaw.trim()
  const en = enRaw.trim()
  if (!en) return ar
  return `${PREFIX}${JSON.stringify({ ar: ar || en, en })}`
}

function buildDescription(program: (typeof ARES_CONSULTATION_PROGRAMS)[number]): string {
  const bodyAr = [
    program.descriptionAr,
    "",
    "يشمل:",
    ...program.includesAr.map((line) => `• ${line}`),
    ...(program.idealForAr?.length
      ? ["", "مناسب لـ:", ...program.idealForAr.map((line) => `• ${line}`)]
      : []),
    "",
    `الاستثمار: ${program.investmentAr}`,
  ].join("\n")

  const bodyEn = [
    program.descriptionEn,
    "",
    "Includes:",
    ...program.includesEn.map((line) => `• ${line}`),
    ...(program.idealForEn?.length
      ? ["", "Ideal For:", ...program.idealForEn.map((line) => `• ${line}`)]
      : []),
    "",
    `Investment: ${program.investmentEn}`,
  ].join("\n")

  const tagged = `${PROGRAM_TAG}${program.id}\n\n${bodyAr}`
  return serializeLocalized(tagged, `${PROGRAM_TAG}${program.id}\n\n${bodyEn}`)
}

const DURATION_DAYS: Record<ConsultationProgramId, number> = {
  discovery: 7,
  expert: 14,
  strategic: 30,
  executive: 30,
}

const PRICE: Record<ConsultationProgramId, number> = {
  discovery: 0,
  expert: 99,
  strategic: 299,
  executive: 1200,
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ subdomain: "ares" }, { slug: "ares" }],
    },
    select: { id: true, subdomain: true, name: true },
  })
  if (!tenant) throw new Error("Ares tenant not found (subdomain: ares)")

  let created = 0
  let updated = 0

  for (const program of ARES_CONSULTATION_PROGRAMS) {
    const tag = `${PROGRAM_TAG}${program.id}`
    const existing = await prisma.globalPlan.findFirst({
      where: {
        tenantId: tenant.id,
        description: { contains: tag },
      },
    })

    const name = serializeLocalized(
      `${program.number} — ${program.titleAr}`,
      `${program.number} — ${program.titleEn}`
    )
    const description = buildDescription(program)
    const data = {
      tenantId: tenant.id,
      name,
      description,
      price: PRICE[program.id],
      durationDays: DURATION_DAYS[program.id],
      isActive: true,
    }

    if (existing) {
      await prisma.globalPlan.update({ where: { id: existing.id }, data })
      updated += 1
    } else {
      await prisma.globalPlan.create({ data })
      created += 1
    }
  }

  console.log(
    `Ares consultation plans seeded for ${tenant.name} (${tenant.subdomain}): ${created} created, ${updated} updated`
  )
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
