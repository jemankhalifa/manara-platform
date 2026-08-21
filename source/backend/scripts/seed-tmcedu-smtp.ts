/**
 * Seeds SMTP email settings for tmcedu-com tenant only.
 * Does not modify global or other tenant email settings.
 *
 * Usage: TMCEDU_SMTP_PASSWORD='...' npx tsx scripts/seed-tmcedu-smtp.ts
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const EMAIL_ROWS: Array<{ key: string; value: string }> = [
  { key: "email_provider", value: "smtp" },
  { key: "smtp_host", value: "smtp.hostinger.com" },
  { key: "smtp_port", value: "465" },
  { key: "smtp_username", value: "app@anmka.com" },
  { key: "smtp_password", value: process.env.TMCEDU_SMTP_PASSWORD || "Anmka@2506" },
  { key: "from_email", value: "app@anmka.com" },
]

async function main() {
  const candidates = await prisma.tenant.findMany({
    select: { id: true, subdomain: true, name: true, customDomain: true },
  })
  const tenant = candidates.find((t) => isTmceduTenantRecord(t))
  if (!tenant) throw new Error("Tenant not found: tmcedu-com")

  for (const row of EMAIL_ROWS) {
    const existing = await prisma.platformSetting.findFirst({
      where: { tenantId: tenant.id, group: "email", key: row.key },
    })
    if (existing) {
      await prisma.platformSetting.update({
        where: { id: existing.id },
        data: { value: row.value },
      })
    } else {
      await prisma.platformSetting.create({
        data: {
          tenantId: tenant.id,
          group: "email",
          key: row.key,
          value: row.value,
        },
      })
    }
    console.log(`email.${row.key} → set for ${tenant.subdomain}`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
