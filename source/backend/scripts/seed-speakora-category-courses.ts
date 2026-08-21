/**
 * Seeds Speakora category courses (one per homepage category) and sets homepage order.
 * Safe to re-run — upserts by slug per tenant.
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const SUBDOMAIN = "speakora"

const CATEGORY_COURSES = [
  {
    slug: "conversation",
    titleAr: "المحادثة",
    titleEn: "Conversation",
    color: "#001f1a",
    icon: "headphones",
    bullets_ar: ["تطوير الطلاقة", "جلسات تفاعلية", "تصحيح النطق"],
    bullets_en: ["Fluency building", "Interactive sessions", "Pronunciation feedback"],
    level_ar: "جميع المستويات",
    level_en: "All levels",
    descriptionAr: "كورس المحادثة لتطوير الطلاقة والثقة في التحدث بالإنجليزية.",
    descriptionEn: "Conversation course to build fluency and speaking confidence.",
    level: "all",
  },
  {
    slug: "language-rules",
    titleAr: "قواعد اللغة",
    titleEn: "Language Rules",
    color: "#1c6b6b",
    icon: "book-open",
    bullets_ar: ["أساسيات القواعد", "تمارين عملية", "مراجعات دورية"],
    bullets_en: ["Grammar foundations", "Practical exercises", "Regular reviews"],
    level_ar: "مبتدئ - متقدم",
    level_en: "Beginner - Advanced",
    descriptionAr: "كورس قواعد اللغة لتأسيس قوي في الإنجليزية.",
    descriptionEn: "Language rules course for a solid English foundation.",
    level: "intermediate",
  },
  {
    slug: "reading-writing",
    titleAr: "القراءة والكتابة",
    titleEn: "Reading & Writing",
    color: "#002b23",
    icon: "pen-line",
    bullets_ar: ["مهارات أكاديمية", "مفردات غنية", "تعبير واضح"],
    bullets_en: ["Academic skills", "Rich vocabulary", "Clear expression"],
    level_ar: "مبتدئ - متقدم",
    level_en: "Beginner - Advanced",
    descriptionAr: "كورس القراءة والكتابة لتعزيز المهارات الأكاديمية.",
    descriptionEn: "Reading and writing course for academic skill building.",
    level: "intermediate",
  },
  {
    slug: "business-english",
    titleAr: "إنجليزية الأعمال",
    titleEn: "Business English",
    color: "#5e2d6b",
    icon: "briefcase",
    bullets_ar: ["لغة مهنية", "عروض تقديمية", "مراسلات عمل"],
    bullets_en: ["Professional language", "Presentations", "Business correspondence"],
    level_ar: "متوسط - متقدم",
    level_en: "Intermediate - Advanced",
    descriptionAr: "كورس إنجليزية الأعمال للتواصل المهني بثقة.",
    descriptionEn: "Business English course for confident professional communication.",
    level: "advanced",
  },
] as const

function parseSiteContent(raw: string | null | undefined): Record<string, string> {
  if (!raw?.trim()) return {}
  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: SUBDOMAIN },
    select: { id: true, subdomain: true, siteContent: true },
  })
  if (!tenant) throw new Error(`Tenant not found: ${SUBDOMAIN}`)

  const tenantId = tenant.id
  console.log(`Seeding Speakora category courses for ${tenant.subdomain} (${tenantId})`)

  const instructor =
    (await prisma.user.findFirst({
      where: { tenantId, role: { in: ["ADMIN", "INSTRUCTOR", "TEACHER"] } },
      select: { id: true, email: true, name: true },
    })) ??
    (await prisma.user.findFirst({
      where: { tenantId },
      select: { id: true, email: true, name: true },
    }))
  if (!instructor) throw new Error(`No instructor/admin user for tenant ${SUBDOMAIN}`)

  const courseIds: string[] = []

  for (const [index, cat] of CATEGORY_COURSES.entries()) {
    const existing = await prisma.course.findFirst({
      where: { tenantId, slug: cat.slug },
      select: { id: true },
    })

    const data = {
      title: cat.titleAr,
      titleAr: cat.titleAr,
      slug: cat.slug,
      description: cat.descriptionEn,
      descriptionAr: cat.descriptionAr,
      learningOutcomesAr: cat.bullets_ar.join("\n"),
      learningOutcomes: cat.bullets_en.join("\n"),
      level: cat.level,
      ageLabel: cat.level_ar,
      status: "PUBLISHED" as const,
      price: 0,
      currency: "USD",
      language: "ar",
      featured: index === 0,
      instructorId: instructor.id,
      tenantId,
    }

    const course = existing
      ? await prisma.course.update({ where: { id: existing.id }, data, select: { id: true } })
      : await prisma.course.create({ data, select: { id: true } })

    courseIds.push(course.id)
    console.log(`  ✓ ${cat.titleAr} (${cat.slug}) → ${course.id}`)
  }

  const courseCards = CATEGORY_COURSES.map((cat, index) => ({
    course_id: courseIds[index],
    color: cat.color,
    icon: cat.icon,
    title_ar: cat.titleAr,
    title_en: cat.titleEn,
    bullets_ar: [...cat.bullets_ar],
    bullets_en: [...cat.bullets_en],
    level_ar: cat.level_ar,
    level_en: cat.level_en,
    order: index,
  }))

  const siteContent = parseSiteContent(tenant.siteContent)
  const nextSiteContent = {
    ...siteContent,
    speakora_home_course_order_json: JSON.stringify({ order: courseIds }),
    speakora_home_course_cards_json: JSON.stringify({ cards: courseCards }),
  }

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { siteContent: JSON.stringify(nextSiteContent) },
  })

  console.log(`Updated homepage order (${courseIds.length} courses) and card styling.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
