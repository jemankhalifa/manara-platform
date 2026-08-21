/**
 * Seeds TMC Edu homepage FAQ (ischooltech.com content, ischool.sa-style section).
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"
import { TMCEDU_DEFAULT_FAQS } from "../../lib/tmcedu-faq-data"

const prisma = new PrismaClient()

const FAQ_JSON = {
  items: TMCEDU_DEFAULT_FAQS.map((item) => ({ ...item })),
}

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { subdomain: "tmcedu-com" } })
  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error("tmcedu-com tenant not found")
  }

  let siteContent: Record<string, string> = {}
  let sectionConfig: Record<string, boolean> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }
  try {
    sectionConfig = JSON.parse(tenant.sectionConfig || "{}")
  } catch {
    sectionConfig = {}
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify({
        ...siteContent,
        faq_home_title: "أسئلة شائعة",
        faq_home_title_en: "Frequently Asked Questions",
        faq_home_json: JSON.stringify(FAQ_JSON),
      }),
      sectionConfig: JSON.stringify({
        ...sectionConfig,
        about: true,
        faq_home: true,
      }),
    },
  })

  console.log(`Seeded FAQ for ${tenant.name} (tmcedu-com)`)
  console.log(`- ${FAQ_JSON.items.length} FAQ items`)
  console.log("- sectionConfig.about: true")
  console.log("- sectionConfig.faq_home: true")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
