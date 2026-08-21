/**
 * Seed TMC Edu global subscription plans (ACCELERATOR, ACHIEVER, CHAMPION).
 * Idempotent: updates existing rows tagged with __tmcedu_plan__:<id>.
 *
 * Usage: npx tsx scripts/seed-tmcedu-global-plans.ts
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()
const PREFIX = "__i18n__:"
const PLAN_TAG = "__tmcedu_plan__:"

type TmceduPlanId = "accelerator" | "achiever" | "champion"

type TmceduPlanSeed = {
  id: TmceduPlanId
  nameEn: string
  nameAr: string
  subtitleEn: string
  subtitleAr: string
  durationLabelEn: string
  durationLabelAr: string
  durationDays: number
  price: number
  featuresEn: string[]
  featuresAr: string[]
}

const TMCEDU_PLANS: TmceduPlanSeed[] = [
  {
    id: "accelerator",
    nameEn: "ACCELERATOR",
    nameAr: "المسرّع",
    subtitleEn: "Launch Your Coding Journey",
    subtitleAr: "انطلق في رحلة البرمجة",
    durationLabelEn: "3 Months - 12 Live Sessions",
    durationLabelAr: "3 أشهر - 12 جلسة مباشرة",
    durationDays: 90,
    price: 0,
    featuresEn: [
      "3-month development path",
      "12 live sessions with the coach",
      "Customer support",
      "Hands-on projects",
      "1 free workshop",
      "Postpone up to 2 sessions",
    ],
    featuresAr: [
      "مسار تطور لمدة 3 شهور",
      "12 جلسة مباشرة مع المدرب",
      "خدمة عملاء",
      "مشاريع عملية",
      "ورشة مجانية",
      "تأجيل حتي جلستين",
    ],
  },
  {
    id: "achiever",
    nameEn: "ACHIEVER",
    nameAr: "المتميّز",
    subtitleEn: "Build Real Digital Products",
    subtitleAr: "ابنِ منتجات رقمية حقيقية",
    durationLabelEn: "6 Months - 24 Live Sessions",
    durationLabelAr: "6 أشهر - 24 جلسة مباشرة",
    durationDays: 180,
    price: 0,
    featuresEn: [
      "6-month development path",
      "24 live sessions with the coach",
      "Customer support",
      "More content and hands-on projects",
      "Certificate",
      "2 free workshops",
      "Monthly reports for parents",
      "Postpone up to 6 sessions",
    ],
    featuresAr: [
      "مسار تطور لمدة 6 شهور",
      "24 جلسة مباشرة مع المدرب",
      "خدمة عملاء",
      "محتوى ومشاريع عملية أكثر",
      "شهادة",
      "ورشتين مجانية",
      "تقارير شهرية لولي الامر",
      "تأجيل حتي 6 جلسات",
    ],
  },
  {
    id: "champion",
    nameEn: "CHAMPION",
    nameAr: "البطل",
    subtitleEn: "Master the Full Tech Stack",
    subtitleAr: "أتقن مجموعة المهارات التقنية الكاملة",
    durationLabelEn: "12 Months - 48 Live Sessions",
    durationLabelAr: "12 شهراً - 48 جلسة مباشرة",
    durationDays: 365,
    price: 0,
    featuresEn: [
      "1-year development path",
      "48 live sessions with the coach",
      "Customer support",
      "More content and hands-on projects",
      "Certificate",
      "5 free workshops",
      "Monthly reports for parents",
      "Competition participation",
      "Postpone up to 12 sessions",
      "Golden guarantee — refund anytime",
    ],
    featuresAr: [
      "مسار تطور لمدة سنة",
      "48 جلسة مباشرة مع المدرب",
      "خدمة عملاء",
      "محتوى ومشاريع عملية أكثر",
      "شهادة",
      "خمس ورش مجانية",
      "تقارير شهرية لولي الامر",
      "المشاركة في المسابقات",
      "تأجيل حتي 12 جلسة",
      "ضمان ذهبي - تقدر تسترجع المبلغ بأي وقت",
    ],
  },
]

function serializeLocalized(arRaw: string, enRaw: string): string {
  const ar = arRaw.trim()
  const en = enRaw.trim()
  if (!en) return ar
  return `${PREFIX}${JSON.stringify({ ar: ar || en, en })}`
}

function buildDescription(plan: TmceduPlanSeed): string {
  const bodyAr = [plan.subtitleAr, ...plan.featuresAr].join("\n")
  const bodyEn = [plan.subtitleEn, ...plan.featuresEn].join("\n")

  const tagged = `${PLAN_TAG}${plan.id}\n\n${bodyAr}`
  return serializeLocalized(tagged, `${PLAN_TAG}${plan.id}\n\n${bodyEn}`)
}

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { subdomain: "tmcedu-com" } })
  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error("tmcedu-com tenant not found")
  }

  let features: Record<string, unknown> = {}
  try {
    features = JSON.parse(tenant.features || "{}")
  } catch {
    features = {}
  }

  if (features.subscriptions !== true) {
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        features: JSON.stringify({ ...features, subscriptions: true }),
      },
    })
    console.log("Enabled subscriptions feature for tmcedu-com")
  }

  let created = 0
  let updated = 0

  for (const plan of TMCEDU_PLANS) {
    const tag = `${PLAN_TAG}${plan.id}`
    const existing = await prisma.globalPlan.findFirst({
      where: {
        tenantId: tenant.id,
        description: { contains: tag },
      },
    })

    const data = {
      tenantId: tenant.id,
      name: serializeLocalized(plan.nameAr, plan.nameEn),
      description: buildDescription(plan),
      price: plan.price,
      durationDays: plan.durationDays,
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
    `TMC Edu global plans seeded for ${tenant.name} (tmcedu-com): ${created} created, ${updated} updated`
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
