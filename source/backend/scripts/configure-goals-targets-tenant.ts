/**
 * Applies doc-aligned page/feature flags and Bourse site copy to goals-targets only.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const SUBDOMAIN = "goals-targets"

const FEATURES = {
  courses: true,
  store: false,
  community: false,
  instructors: false,
  subscriptions: true,
  blog: true,
  recommendations: true,
  messages: true,
  live_sessions: false,
  certificates: false,
  exams: false,
  assignments: false,
  live_payments: true,
  trial_policy: "registration",
}

const SECTION_CONFIG = {
  hero: true,
  categories: false,
  latest_products: false,
  partners: false,
  features: false,
  courses: true,
  instructors: false,
  about: false,
  testimonials: false,
  cta: false,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
}

const PAGE_CONFIG = {
  home: true,
  courses: true,
  store: false,
  about: false,
  contact: false,
  community: false,
  instructors: false,
  blog: true,
  recommendations: true,
  plans: true,
}

const SITE_CONTENT = {
  site_name: "Goals Targets",
  navbar_tagline: "تعلّم البورصة. تابع التوصيات. قرّر بثقة.",
  navbar_tagline_en: "Learn the market. Follow recommendations. Trade with confidence.",
  navbar_logo_subtitle: "منصة البورصة والتوصيات",
  navbar_logo_subtitle_en: "Bourse & recommendations platform",
  hero_badge: "Goals Targets",
  hero_badge_en: "Goals Targets",
  hero_title: "منصتك العربية للبورصة والتوصيات",
  hero_title_en: "Your Arabic bourse & recommendations platform",
  hero_subtitle:
    "دورات تعليمية في الأسواق، مدونة للجميع، وتوصيات حصرية للمشتركين — مع تجربة مجانية 3 أيام للأعضاء الجدد.",
  hero_subtitle_en:
    "Market courses, public blog, and member-only trade recommendations — plus a 3-day free trial for new members.",
  hero_cta_primary: "ابدأ التجربة المجانية",
  hero_cta_primary_en: "Start free trial",
  hero_cta_secondary: "تصفح الدورات",
  hero_cta_secondary_en: "Browse courses",
  courses_title: "دورات البورصة",
  courses_title_en: "Market courses",
  courses_subtitle: "محتوى فيديو منظم يشرح التحليل والتداول خطوة بخطوة.",
  courses_subtitle_en: "Structured video lessons on analysis and trading, step by step.",
  footer_description: "منصة عربية للتعليم في البورصة، التوصيات، والدردشة مع الفريق.",
  footer_description_en: "An Arabic-first bourse education platform with recommendations and member chat.",
}

const REGISTRATION_CONFIG = {
  student: true,
  instructor: false,
  teacher: false,
  parent: false,
}

const GENERAL_SETTINGS = {
  multi_trainer: false,
  show_categories_in_header: false,
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
  default_language: "ar",
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: SUBDOMAIN },
    select: { id: true, subdomain: true, siteContent: true },
  })
  if (!tenant) throw new Error(`Tenant not found: ${SUBDOMAIN}`)

  let existingSiteContent: Record<string, string> = {}
  if (tenant.siteContent) {
    try {
      existingSiteContent = JSON.parse(tenant.siteContent) as Record<string, string>
    } catch {
      existingSiteContent = {}
    }
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      language: "ar",
      features: JSON.stringify(FEATURES),
      pageConfig: JSON.stringify(PAGE_CONFIG),
      sectionConfig: JSON.stringify(SECTION_CONFIG),
      siteContent: JSON.stringify({ ...existingSiteContent, ...SITE_CONTENT }),
      registrationConfig: JSON.stringify(REGISTRATION_CONFIG),
      generalSettings: JSON.stringify(GENERAL_SETTINGS),
    },
  })

  console.log(`Updated Goals Targets (Bourse) config for ${tenant.subdomain} (${tenant.id})`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
