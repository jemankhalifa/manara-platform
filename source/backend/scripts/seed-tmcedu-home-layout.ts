/**
 * Seeds TMC Edu homepage section order, visibility toggles, and subscriptions for global plans.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const TMCEDU_HOME_SECTION_ORDER = [
  "hero",
  "about",
  "services",
  "personal_partners",
  "student_projects",
  "global_plans",
  "testimonials",
  "faq_home",
  "cta",
] as const

const prisma = new PrismaClient()

const SECTION_CONFIG = {
  hero: true,
  about: true,
  services: true,
  personal_partners: true,
  corporate_partners: false,
  student_projects: true,
  testimonials: true,
  faq_home: true,
  cta: true,
  categories: false,
  latest_products: false,
  partners: false,
  features: false,
  courses: false,
  instructors: false,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
}

const FEATURES = {
  courses: false,
  store: false,
  community: false,
  instructors: false,
  subscriptions: true,
  blog: true,
  recommendations: false,
  messages: true,
  live_sessions: false,
  certificates: false,
  exams: false,
  assignments: false,
  gamification: true,
}

const SUCCESS_STORIES_BLOCK = {
  id: "tmcedu-success-stories",
  type: "successStories",
  enabled: true,
  data: {
    title: { ar: "قصص النجاح", en: "Success Stories" },
    subtitle: {
      ar: "رحلات طلابنا من الفكرة إلى المشروع المكتمل.",
      en: "Our students' journeys from idea to finished project.",
    },
    items: [
      {
        name: "أحمد",
        text: "بدأت رحلتي في TMC بدون أي خبرة برمجية، واليوم أطور تطبيقاتي الخاصة وأعرضها في معرض المشاريع.",
      },
      {
        name: "سارة",
        text: "تعلمت الروبوتات والذكاء الاصطناعي بطريقة ممتعة، وشاركت فريقي في مسابقات تقنية حقيقية.",
      },
      {
        name: "يوسف",
        text: "المدربون ساعدوني أحول أفكاري إلى مشاريع عملية، والآن أخطط لمسار تقني مستقبلي.",
      },
    ],
    speedSeconds: 28,
  },
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: "tmcedu-com" },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error("Tenant tmcedu-com not found")
  }

  let siteContent: Record<string, unknown> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }

  let sectionConfig: Record<string, boolean> = {}
  try {
    sectionConfig = JSON.parse(tenant.sectionConfig || "{}")
  } catch {
    sectionConfig = {}
  }

  const pageBuilderConfig =
    siteContent.pageBuilderConfig && typeof siteContent.pageBuilderConfig === "object"
      ? (siteContent.pageBuilderConfig as Record<string, unknown>)
      : { version: 1, pages: {} }

  const pages =
    pageBuilderConfig.pages && typeof pageBuilderConfig.pages === "object"
      ? (pageBuilderConfig.pages as Record<string, unknown>)
      : {}

  const home =
    pages.home && typeof pages.home === "object"
      ? (pages.home as Record<string, unknown>)
      : { blocks: [] }

  const blocks = Array.isArray(home.blocks) ? [...home.blocks] : []
  const hasSuccessStories = blocks.some((b) => b && (b as { type?: string }).type === "successStories")
  if (!hasSuccessStories) {
    blocks.push(SUCCESS_STORIES_BLOCK)
  }

  const mergedSiteContent = {
    ...siteContent,
    testimonials_title: "قالوا عنا",
    testimonials_title_en: "They Said About Us",
    testimonials_subtitle: "ماذا يقول أولياء الأمور عن TMC Edu",
    testimonials_subtitle_en: "What parents say about TMC Edu",
    section_order_json: JSON.stringify([...TMCEDU_HOME_SECTION_ORDER]),
    pageBuilderConfig: {
      ...pageBuilderConfig,
      version: Number(pageBuilderConfig.version || 1) || 1,
      pages: {
        ...pages,
        home: {
          ...home,
          blocks,
        },
      },
    },
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      features: JSON.stringify(FEATURES),
      sectionConfig: JSON.stringify({ ...sectionConfig, ...SECTION_CONFIG }),
      siteContent: JSON.stringify(mergedSiteContent),
    },
  })

  await prisma.platformSetting.upsert({
    where: { key_tenantId: { key: "subscriptions_purchase_enabled", tenantId: tenant.id } },
    create: {
      key: "subscriptions_purchase_enabled",
      value: "true",
      group: "purchase",
      tenantId: tenant.id,
    },
    update: { value: "true" },
  })

  console.log(`Seeded TMC Edu homepage layout for ${tenant.subdomain}`)
  console.log("- section order:", TMCEDU_HOME_SECTION_ORDER.join(" → "))
  console.log("- sectionConfig toggles enabled")
  console.log("- subscriptions feature + purchase policy enabled")
  console.log("- success stories block ensured on home page builder")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
