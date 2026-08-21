/**
 * Seed Speakora homepage student reviews (admin-created, approved, showOnHomepage).
 * Safe to re-run: skips if homepage reviews already exist for the tenant.
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const SUBDOMAIN = "speakora"

const REVIEWS: Array<{
  authorName: string
  authorRole: string
  rating: number
  commentEn: string
  commentAr: string
}> = [
  {
    authorName: "سارة الحارثي",
    authorRole: "طالبة — المحادثة",
    rating: 5,
    commentEn:
      "I finally feel confident speaking English at work. The lessons are practical and the teacher corrects me gently until I get it right.",
    commentAr:
      "صرت أتكلم إنجليزي بثقة في الشغل. الدروس عملية والمعلمة تصحح لي بلطف لحد ما أتقن النطق.",
  },
  {
    authorName: "محمد العبري",
    authorRole: "طالب — IELTS",
    rating: 5,
    commentEn:
      "My IELTS speaking score improved a lot. Clear structure, weekly practice, and feedback that actually helped me on exam day.",
    commentAr:
      "درجتي في قسم المحادثة لـ IELTS ارتفعت كثير. خطة واضحة، تدريب أسبوعي، وملاحظات ساعدتني يوم الاختبار.",
  },
  {
    authorName: "فاطمة البلوشي",
    authorRole: "طالبة — المبتدئين",
    rating: 5,
    commentEn:
      "I started from almost zero. Now I can introduce myself and hold a simple conversation. Speakora made learning feel easy.",
    commentAr:
      "بدأت من الصفر تقريبًا، والآن أقدر أعرّف بنفسي وأتكلم محادثة بسيطة. Speakora خلّت التعلم سهل وممتع.",
  },
  {
    authorName: "أحمد الكندي",
    authorRole: "طالب — القواعد",
    rating: 5,
    commentEn:
      "Grammar finally makes sense. Short explanations and lots of speaking practice — not just memorizing rules.",
    commentAr:
      "القواعد صارت مفهومة أخيرًا. شرح مختصر وتمارين كلام كثيرة، مو بس حفظ القواعد.",
  },
  {
    authorName: "نورة الشقصي",
    authorRole: "طالبة — القراءة والكتابة",
    rating: 5,
    commentEn:
      "My writing became clearer and more professional. Great for university assignments and emails.",
    commentAr:
      "كتابتي صارت أوضح وأكثر احترافية. مفيد جدًا لمهام الجامعة والإيميلات.",
  },
  {
    authorName: "يوسف الراشدي",
    authorRole: "طالب — محادثة متقدمة",
    rating: 5,
    commentEn:
      "Flexible schedule and real conversation practice. I recommend Speakora to anyone who wants to speak, not just study.",
    commentAr:
      "مواعيد مرنة وتمارين محادثة حقيقية. أنصح بـ Speakora لأي شخص يبي يتكلم مو بس يذاكر.",
  },
]

async function main() {
  const tenant = await prisma.tenant.findUnique({
    where: { subdomain: SUBDOMAIN },
    select: { id: true, sectionConfig: true, siteContent: true },
  })
  if (!tenant) throw new Error(`Tenant subdomain "${SUBDOMAIN}" not found`)

  const existing = await prisma.review.count({
    where: {
      tenantId: tenant.id,
      status: "APPROVED",
      showOnHomepage: true,
      isAdminCreated: true,
    },
  })
  if (existing > 0) {
    console.log(`Speakora already has ${existing} homepage review(s); skipping create.`)
  } else {
    for (const r of REVIEWS) {
      await prisma.review.create({
        data: {
          userId: null,
          courseId: null,
          tenantId: tenant.id,
          rating: r.rating,
          comment: `${r.commentEn}\n---\n${r.commentAr}`,
          reviewType: "TEXT",
          authorName: r.authorName,
          authorRole: r.authorRole,
          authorAvatar: null,
          isAdminCreated: true,
          status: "APPROVED",
          showOnHomepage: true,
        },
      })
    }
    console.log(`Created ${REVIEWS.length} Speakora homepage reviews.`)
  }

  let sectionConfig: Record<string, unknown> = {}
  try {
    sectionConfig = tenant.sectionConfig ? JSON.parse(tenant.sectionConfig) : {}
  } catch {
    sectionConfig = {}
  }
  sectionConfig.testimonials = true
  sectionConfig.speakora_testimonials = true

  let siteContent: Record<string, string> = {}
  try {
    siteContent = tenant.siteContent ? JSON.parse(tenant.siteContent) : {}
  } catch {
    siteContent = {}
  }
  siteContent.testimonials_title = siteContent.testimonials_title || "آراء الطلاب"
  siteContent.testimonials_title_en = siteContent.testimonials_title_en || "What our students say"
  siteContent.testimonials_subtitle =
    siteContent.testimonials_subtitle || "ماذا يقول طلاب Speakora عن تجربتهم"
  siteContent.testimonials_subtitle_en =
    siteContent.testimonials_subtitle_en || "What Speakora students say about their experience"

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      sectionConfig: JSON.stringify(sectionConfig),
      siteContent: JSON.stringify(siteContent),
    },
  })
  console.log("Enabled testimonials section + ensured titles for Speakora.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
