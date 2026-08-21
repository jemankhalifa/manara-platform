/**
 * Applies TMC Edu marketing nav/CMS defaults to tmcedu-com only.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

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

const PAGE_CONFIG = {
  home: true,
  courses: false,
  store: false,
  about: false,
  contact: true,
  community: false,
  instructors: false,
  blog: true,
  recommendations: false,
  plans: false,
}

const SITE_CONTENT = {
  site_name: "TMC Edu",
  /** Login page hero title only — /login branding, not site-wide business name. */
  login_brand_title: "TmcMakers.com",
  login_brand_title_en: "TmcMakers.com",
  navbar_logo_subtitle: "التعليم والتدريب",
  navbar_logo_subtitle_en: "Education & Training",
  footer_description: "منصة TMC للبرامج التعليمية، شراكات المدارس، وبوابة أولياء الأمور.",
  footer_description_en: "TMC platform for programs, school partnerships, and parent resources.",
}

const REGISTRATION_CONFIG = {
  student: true,
  instructor: false,
  teacher: false,
  parent: true,
}

const GENERAL_SETTINGS = {
  multi_trainer: false,
  show_categories_in_header: false,
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
  default_language: "ar",
}

const CMS_PAGES: Array<{
  slug: string
  title: string
  titleAr: string
  content: string
  contentAr: string
}> = [
  {
    slug: "programs",
    title: "Programs",
    titleAr: "البرامج",
    content: "<p>Welcome to TMC programs. Edit this page in Admin → Content → Landing Pages.</p>",
    contentAr: "<p>مرحباً بكم في برامج TMC. عدّل هذه الصفحة من لوحة التحكم → المحتوى → صفحات الهبوط.</p>",
  },
  {
    slug: "student-projects",
    title: "Student Projects",
    titleAr: "مشاريع الطلاب",
    content: "<p>Explore student projects and achievements. Content is managed by your tenant admin.</p>",
    contentAr: "<p>استكشف مشاريع وإنجازات الطلاب. يُدار المحتوى من لوحة تحكم الأكاديمية.</p>",
  },
  {
    slug: "schools-partnership",
    title: "Schools Partnership",
    titleAr: "شراكات المدارس",
    content: "<p>Information about school partnerships with TMC. Update this section in the content admin.</p>",
    contentAr: "<p>معلومات عن شراكات المدارس مع TMC. حدّث هذا القسم من إدارة المحتوى.</p>",
  },
  {
    slug: "about-tmc",
    title: "About TMC",
    titleAr: "عن TMC",
    content: "<p>Learn about TMC mission, vision, and team. Edit in Landing Pages.</p>",
    contentAr: "<p>تعرّف على رسالة ورؤية وفريق TMC. التعديل من صفحات الهبوط.</p>",
  },
  {
    slug: "certifications",
    title: "Certifications",
    titleAr: "الشهادات",
    content:
      "<p>We issue official certificates when students complete courses and learning paths. Use the verification form on this page to confirm any certificate issued by TMC Edu.</p>",
    contentAr:
      "<p>نمنح طلابنا شهادات رسمية عند إتمام الدورات والمسارات التعليمية. استخدم نموذج التحقق في هذه الصفحة للتأكد من صحة أي شهادة صادرة عن TMC Edu.</p>",
  },
  {
    slug: "contact",
    title: "Contact",
    titleAr: "تواصل معنا",
    content: "<p>Reach TMC for inquiries and support. Add your contact details here.</p>",
    contentAr: "<p>تواصل مع TMC للاستفسارات والدعم. أضف بيانات التواصل هنا.</p>",
  },
  {
    slug: "parent-portal",
    title: "Parent Portal",
    titleAr: "بوابة أولياء الأمور",
    content: "<p>Resources and information for parents. Manage this page in Admin → Content.</p>",
    contentAr: "<p>موارد ومعلومات لأولياء الأمور. إدارة الصفحة من لوحة التحكم → المحتوى.</p>",
  },
]

async function main() {
  const candidates = await prisma.tenant.findMany({
    select: { id: true, subdomain: true, name: true, customDomain: true, siteContent: true },
  })
  const tenant = candidates.find((t) => isTmceduTenantRecord(t))
  if (!tenant) throw new Error("Tenant not found: TMC Edu (tmcedu-com host / tmcEdu name)")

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

  for (const page of CMS_PAGES) {
    const existing = await prisma.content.findFirst({
      where: { tenantId: tenant.id, slug: page.slug, type: "PAGE" },
      select: { id: true },
    })
    const data = {
      type: "PAGE" as const,
      title: page.title,
      titleAr: page.titleAr,
      content: page.content,
      contentAr: page.contentAr,
      slug: page.slug,
      status: "published" as const,
      showInNavbar: false,
      navLabel: null,
      navLabelAr: null,
      navParentId: null,
      tenantId: tenant.id,
    }
    if (existing) {
      await prisma.content.update({
        where: { id: existing.id },
        data: {
          title: data.title,
          titleAr: data.titleAr,
          content: data.content,
          contentAr: data.contentAr,
          status: data.status,
          showInNavbar: false,
        },
      })
      console.log(`Updated PAGE /${page.slug}`)
    } else {
      await prisma.content.create({ data })
      console.log(`Created PAGE /${page.slug}`)
    }
  }

  console.log(`Configured TMC Edu tenant ${tenant.subdomain} (${tenant.id})`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
