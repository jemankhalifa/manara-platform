/**
 * Enables gamification + leaderboard settings for TMC Edu (tmcedu-com).
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { DEFAULT_GAMIFICATION_SETTINGS } from "../src/lib/gamification-settings"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  let features: Record<string, boolean> = {}
  try {
    features = JSON.parse(tenant.features || "{}")
  } catch {
    features = {}
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      features: JSON.stringify({ ...features, gamification: true }),
    },
  })

  for (const [key, value] of Object.entries(DEFAULT_GAMIFICATION_SETTINGS)) {
    await prisma.platformSetting.upsert({
      where: { key_tenantId: { key, tenantId: tenant.id } },
      create: { key, value: String(value), group: "gamification", tenantId: tenant.id },
      update: { value: String(value) },
    })
  }

  let siteContent: Record<string, string> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify({
        ...siteContent,
        tmcedu_leaderboard_title: "لوحة المتصدرين",
        tmcedu_leaderboard_title_en: "Student Leaderboard",
        tmcedu_leaderboard_subtitle: "أبرز الطلاب حسب نقاط الخبرة في كل مرحلة دراسية",
        tmcedu_leaderboard_subtitle_en: "Top students by experience points in each grade band",
      }),
    },
  })

  console.log(`Enabled gamification for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
  console.log("- features.gamification: true")
  console.log("- platformSetting gamification group seeded (leaderboard_enabled: true)")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
