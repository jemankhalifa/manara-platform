import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const testimonials = [
  {
    rating: 5,
    en: "The platform helped me organize my legal studies and apply concepts directly at work.",
    ar: "المنصة ساعدتني أنظم دراستي القانونية وأطبق المفاهيم مباشرة في الشغل.",
  },
  {
    rating: 5,
    en: "Practical examples and clear explanations made every lesson easy to follow.",
    ar: "الأمثلة العملية والشرح الواضح خلوا كل درس سهل المتابعة.",
  },
  {
    rating: 4,
    en: "Excellent instructors and very useful case-based discussions.",
    ar: "مدرسين ممتازين ونقاشات مبنية على حالات حقيقية ومفيدة جدا.",
  },
  {
    rating: 5,
    en: "I improved my contract drafting skills in a short time thanks to these courses.",
    ar: "طورت مهاراتي في صياغة العقود في وقت قصير بفضل الكورسات دي.",
  },
  {
    rating: 5,
    en: "Great learning experience, and the content quality is consistently high.",
    ar: "تجربة تعليمية رائعة وجودة المحتوى عالية بشكل مستمر.",
  },
]

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ subdomain: "money-map" }, { slug: "money-map" }, { domain: { contains: "money-map" } }],
    },
    select: { id: true, subdomain: true },
  })

  if (!tenant) throw new Error("money-map tenant not found")

  const users = await prisma.user.findMany({
    where: { tenantId: tenant.id },
    select: { id: true },
    take: 20,
  })
  if (users.length === 0) throw new Error("No users found for money-map tenant")

  let courses = await prisma.course.findMany({
    where: { tenantId: tenant.id },
    select: { id: true },
    take: 10,
  })

  if (courses.length === 0) {
    const instructor = await prisma.user.findFirst({
      where: {
        tenantId: tenant.id,
        OR: [{ role: "INSTRUCTOR" }, { role: "ADMIN" }, { role: "TEACHER" }],
      },
      select: { id: true },
    })
    if (!instructor) throw new Error("No instructor/admin found to create fallback course")

    const fallback = await prisma.course.create({
      data: {
        tenantId: tenant.id,
        instructorId: instructor.id,
        title: "Money Map Essentials",
        slug: `money-map-essentials-${Date.now()}`,
        description: "Fallback course for homepage testimonials",
        price: 0,
        status: "PUBLISHED",
      },
      select: { id: true },
    })
    courses = [fallback]
  }

  await prisma.review.deleteMany({
    where: {
      showOnHomepage: true,
      course: { tenantId: tenant.id },
    },
  })

  for (let i = 0; i < 5; i++) {
    const userId = users[i % users.length].id
    const courseId = courses[i % courses.length].id
    const comment = `${testimonials[i].en}\n---\n${testimonials[i].ar}`

    const existing = await prisma.review.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true },
    })

    if (existing) {
      await prisma.review.update({
        where: { id: existing.id },
        data: {
          rating: testimonials[i].rating,
          comment,
          status: "APPROVED",
          reported: false,
          showOnHomepage: true,
        },
      })
    } else {
      await prisma.review.create({
        data: {
          userId,
          courseId,
          rating: testimonials[i].rating,
          comment,
          status: "APPROVED",
          reported: false,
          showOnHomepage: true,
        },
      })
    }
  }

  console.log(`Seeded 5 homepage testimonials for tenant: ${tenant.subdomain}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
