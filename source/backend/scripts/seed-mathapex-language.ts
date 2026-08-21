/**
 * Sets MathApex Academy default language to English (Arabic remains available via switcher).
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isMathapexTenantRecord } from "../src/lib/mathapex"

const prisma = new PrismaClient()

const LANGUAGE_PATCH = {
  default_language: "en",
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
}

async function main() {
  const candidates = await prisma.tenant.findMany({
    select: { id: true, subdomain: true, name: true, customDomain: true, generalSettings: true },
  })
  const tenant = candidates.find((t) => isMathapexTenantRecord(t))
  if (!tenant) throw new Error("Tenant not found: MathApex Academy (mathapex-academy)")

  let existing: Record<string, unknown> = {}
  if (tenant.generalSettings) {
    try {
      existing = JSON.parse(tenant.generalSettings) as Record<string, unknown>
    } catch {
      existing = {}
    }
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      language: "en",
      generalSettings: JSON.stringify({ ...existing, ...LANGUAGE_PATCH }),
    },
  })

  console.log(`Seeded MathApex language for ${tenant.subdomain}: default=en, ar+en enabled`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
