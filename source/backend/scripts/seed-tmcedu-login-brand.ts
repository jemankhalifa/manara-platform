/**
 * Sets TMC Edu login-page brand title only (tmcedu-com tenant).
 * Does not change tenant.name or any other tenant/site.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const LOGIN_BRAND = {
  login_brand_title: "TmcMakers.com",
  login_brand_title_en: "TmcMakers.com",
}

async function main() {
  const candidates = await prisma.tenant.findMany({
    select: { id: true, subdomain: true, name: true, customDomain: true, siteContent: true },
  })
  const tenant = candidates.find((t) => isTmceduTenantRecord(t))
  if (!tenant) throw new Error("Tenant not found: TMC Edu (tmcedu-com)")

  let existing: Record<string, string> = {}
  if (tenant.siteContent) {
    try {
      existing = JSON.parse(tenant.siteContent) as Record<string, string>
    } catch {
      existing = {}
    }
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify({ ...existing, ...LOGIN_BRAND }),
    },
  })

  console.log(`Seeded login brand for ${tenant.subdomain}:`, LOGIN_BRAND.login_brand_title)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
