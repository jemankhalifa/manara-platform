/**
 * Seeds TMC Edu (tmcedu-com) footer contact details.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"
const PRIMARY_PHONE = "+966530868823"

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  let siteContent: Record<string, string> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }

  delete siteContent.footer_phones_json

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      contactEmail: "support@tmc.com",
      contactPhone: PRIMARY_PHONE,
      whatsapp: PRIMARY_PHONE,
      siteContent: JSON.stringify(siteContent),
    },
  })

  const existing = await prisma.platformSetting.findFirst({
    where: { tenantId: tenant.id, group: "branding", key: "contactPhone" },
  })
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value: PRIMARY_PHONE },
    })
  } else {
    await prisma.platformSetting.create({
      data: {
        tenantId: tenant.id,
        group: "branding",
        key: "contactPhone",
        value: PRIMARY_PHONE,
      },
    })
  }

  console.log(`Seeded footer contact for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
  console.log("- contactEmail: support@tmc.com")
  console.log("- contactPhone / whatsapp:", PRIMARY_PHONE)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
