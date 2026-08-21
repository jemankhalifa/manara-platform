/**
 * Seeds demo blog posts, recommendations, one course, and one global plan
 * ONLY for the goals-targets tenant. Safe to re-run (upserts by slug).
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const SUBDOMAIN = "goals-targets"

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: SUBDOMAIN },
    select: { id: true, subdomain: true, name: true },
  })
  if (!tenant) throw new Error(`Tenant not found: subdomain=${SUBDOMAIN}`)

  const tenantId = tenant.id
  console.log(`Seeding demo content for ${tenant.subdomain} (${tenantId})`)

  const instructor =
    (await prisma.user.findFirst({
      where: {
        tenantId,
        role: { in: ["ADMIN", "INSTRUCTOR", "TEACHER"] },
      },
      select: { id: true, email: true },
    })) ??
    (await prisma.user.findFirst({
      where: { tenantId },
      select: { id: true, email: true },
    }))
  if (!instructor) throw new Error(`No user found for tenant ${SUBDOMAIN}`)

  const blogPosts = [
    {
      slug: "welcome-to-goals-targets",
      title: "Welcome to Goals Targets Bourse",
      titleAr: "مرحباً بكم في بورصة Goals Targets",
      content:
        "<p>Your Arabic-first bourse hub: market courses, public articles, and member trade recommendations.</p>",
      contentAr:
        "<p>منصتكم العربية للبورصة: دورات، مقالات، وتوصيات تداول حصرية للأعضاء.</p>",
    },
    {
      slug: "how-subscriptions-work",
      title: "How subscriptions work",
      titleAr: "كيف تعمل الاشتراكات",
      content:
        "<p>Start a 3-day free trial, then choose a plan to unlock recommendations and chat.</p>",
      contentAr:
        "<p>ابدأ تجربة مجانية لمدة 3 أيام، ثم اختر باقة لفتح التوصيات والدردشة.</p>",
    },
  ]

  for (const [index, post] of blogPosts.entries()) {
    await prisma.content.upsert({
      where: { slug_tenantId: { slug: post.slug, tenantId } },
      create: {
        tenantId,
        type: "BLOG",
        status: "published",
        position: index,
        slug: post.slug,
        title: post.title,
        titleAr: post.titleAr,
        content: post.content,
        contentAr: post.contentAr,
        author: "Goals Targets",
      },
      update: {
        type: "BLOG",
        status: "published",
        position: index,
        title: post.title,
        titleAr: post.titleAr,
        content: post.content,
        contentAr: post.contentAr,
      },
    })
  }

  const recommendationPayload = {
    symbol: "XAUUSD",
    market: "Forex",
    direction: "buy",
    entry: "2320",
    targets: ["2335", "2350"],
    stopLoss: "2305",
    status: "published",
    notes: "Demo recommendation — replace with live analysis.",
    notesAr: "توصية تجريبية — استبدلها بتحليلك الفعلي.",
    attachmentUrl: "",
  }

  await prisma.content.upsert({
    where: { slug_tenantId: { slug: "demo-gold-setup", tenantId } },
    create: {
      tenantId,
      type: "RECOMMENDATION",
      status: "published",
      position: 0,
      slug: "demo-gold-setup",
      title: "Gold — demo setup",
      titleAr: "الذهب — إعداد تجريبي",
      content: JSON.stringify(recommendationPayload),
      contentAr: JSON.stringify(recommendationPayload),
      category: "Forex",
      author: "Goals Targets",
    },
    update: {
      type: "RECOMMENDATION",
      status: "published",
      title: "Gold — demo setup",
      titleAr: "الذهب — إعداد تجريبي",
      content: JSON.stringify(recommendationPayload),
      contentAr: JSON.stringify(recommendationPayload),
    },
  })

  const courseSlug = "intro-trading-basics"
  const existingCourse = await prisma.course.findFirst({
    where: { tenantId, slug: courseSlug },
    select: { id: true },
  })
  if (existingCourse) {
    await prisma.course.update({
      where: { id: existingCourse.id },
      data: {
        title: "Intro to Trading Basics",
        titleAr: "مقدمة في أساسيات التداول",
        description: "Demo course with sample lessons for Goals Targets.",
        descriptionAr: "دورة تجريبية بمحتوى نموذجي لمنصة Goals Targets.",
        price: 99,
        status: "PUBLISHED",
        featured: true,
      },
    })
  } else {
    await prisma.course.create({
      data: {
        tenantId,
        instructorId: instructor.id,
        slug: courseSlug,
        title: "Intro to Trading Basics",
        titleAr: "مقدمة في أساسيات التداول",
        description: "Demo course with sample lessons for Goals Targets.",
        descriptionAr: "دورة تجريبية بمحتوى نموذجي لمنصة Goals Targets.",
        price: 99,
        currency: "USD",
        status: "PUBLISHED",
        featured: true,
        language: "ar",
      },
    })
  }

  const planName = "اشتراك التوصيات الشهري"
  const existingPlan = await prisma.globalPlan.findFirst({
    where: { tenantId, durationDays: 30 },
    select: { id: true },
  })
  if (existingPlan) {
    await prisma.globalPlan.update({
      where: { id: existingPlan.id },
      data: {
        name: planName,
        description:
          "وصول كامل لتوصيات البورصة والدردشة مع الفريق.\nتجربة مجانية 3 أيام للأعضاء الجدد.",
        price: 29,
        isActive: true,
      },
    })
  } else {
    await prisma.globalPlan.create({
      data: {
        tenantId,
        name: planName,
        description:
          "وصول كامل لتوصيات البورصة والدردشة مع الفريق.\nتجربة مجانية 3 أيام للأعضاء الجدد.",
        price: 29,
        durationDays: 30,
        isActive: true,
      },
    })
  }

  console.log("Done. Seeded blog, recommendation, course, and global plan for goals-targets only.")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
