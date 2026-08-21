import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const TENANT_SLUG = "dne-sat-academy"

const reviews = [
  {
    authorName: "سارة أحمد",
    authorRole: "طالبة SAT",
    rating: 5,
    comment:
      "أكاديمية DNE SAT غيرت طريقة مذاكرتي تماماً. الدروس واضحة والاستراتيجيات ساعدتني أرفع درجتي في الـ SAT بحوالي ٢٥٠ نقطة.",
  },
  {
    authorName: "عمر صلاح",
    authorRole: "طالب SAT",
    rating: 5,
    comment:
      "المدرسون ممتازون ويشرحون كل مفهوم بطريقة بسيطة وممتعة. دخلت يوم الامتحان وأنا واثق ومستعد.",
  },
  {
    authorName: "نور هاني",
    authorRole: "طالبة EST",
    rating: 5,
    comment:
      "اختبارات التدريب وجلسات التقييم فرّقت معايا جداً. بفضل DNE حسّنت مستواي في الـ EST وقربت من هدفي الجامعي.",
  },
  {
    authorName: "يوسف محمود",
    authorRole: "طالب ACT",
    rating: 5,
    comment:
      "خطة المذاكرة منظمة ومرتبة، والدروس التفاعلية خلّت مفاهيم الـ ACT أسهل. حسّيت بتحسن واضح في وقت قصير.",
  },
  {
    authorName: "مريم خالد",
    authorRole: "طالبة SAT",
    rating: 4,
    comment:
      "المنصة مفيدة جداً والشرح مركز، وكنت أتمنى زيادة في عدد الاختبارات التجريبية. بشكل عام تجربة قوية وتحضير ممتاز.",
  },
  {
    authorName: "أحمد فؤاد",
    authorRole: "طالب EST و ACT",
    rating: 5,
    comment:
      "في DNE مش بس بتحضّر، بتأدّي وبتحقق نتيجة. التوجيه العملي والشرح الواضح ساعدوني أتقن الأجزاء الصعبة في الامتحانات.",
  },
]

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ slug: TENANT_SLUG }, { subdomain: "dne-sat-academy" }],
    },
    select: { id: true, name: true, subdomain: true, slug: true },
  })

  if (!tenant) {
    throw new Error(`Tenant not found for slug=${TENANT_SLUG}`)
  }

  let created = 0
  let updated = 0

  for (const item of reviews) {
    const existing = await prisma.review.findFirst({
      where: {
        tenantId: tenant.id,
        isAdminCreated: true,
        authorName: item.authorName,
      },
      select: { id: true },
    })

    const data = {
      userId: null,
      courseId: null,
      tenantId: tenant.id,
      rating: item.rating,
      comment: item.comment,
      reviewType: "TEXT",
      videoUrl: null,
      authorName: item.authorName,
      authorAvatar: null,
      authorRole: item.authorRole,
      isAdminCreated: true,
      status: "APPROVED",
      showOnHomepage: true,
      reported: false,
    }

    if (existing) {
      await prisma.review.update({ where: { id: existing.id }, data })
      updated += 1
    } else {
      await prisma.review.create({ data })
      created += 1
    }
  }

  const total = await prisma.review.count({
    where: { tenantId: tenant.id, isAdminCreated: true, status: "APPROVED" },
  })

  console.log(
    `DNE SAT reviews ready for ${tenant.name} (${tenant.slug}/${tenant.subdomain}): created=${created}, updated=${updated}, approvedAdminTotal=${total}`,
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
