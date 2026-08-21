import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const AR_CONTENT = {
  about_title: "نبذه عن مجتمع Money Map",
  about_description:
    "نقدم محتوى تعليمي متخصص في العلوم المالية والاقتصادية، يربط بين التحليل النظري والتطبيق العملي في الواقع.\nانضم إلينا لفهم أعمق لحركة الأسواق واتخاذ قرارات مالية أكثر وعيًا.\nنسعى لبناء مجتمع يضم المحللين والمهتمين بالاقتصاد، بهدف تطوير طريقة التفكير الاقتصادي وتحويل البيانات إلى قرارات مؤثرة.",
  about_story_title: "رؤيتنا الأول",
  about_story_text:
    "أن نكون المجتمع التعليمي الأول والملتقى الأكبر لتنمية المهارات المالية في الوطن العربي والشرق الأوسط، والوجهة التي تصنع قادة المال والأعمال",
  about_mission_title: "مهمتنا",
  about_mission_desc:
    "بناء مجتمع واعي مالياً من خلال توفير التعليم المبتكر والتدريب الاستراتيجي، وتمكين أفراده بالأدوات اللازمة لتحويل الأرقام إلى قرارات ناجحة",
  about_vision_title: "رؤيتنا الأول",
  about_vision_desc:
    "أن نكون المجتمع التعليمي الأول والملتقى الأكبر لتنمية المهارات المالية في الوطن العربي والشرق الأوسط، والوجهة التي تصنع قادة المال والأعمال",
  about_goals_title: "أهدافنا (Goals)",
  about_goals_desc:
    "خلق بيئة تعليمية محفزة تدمج بين الجانب الأكاديمي والتطبيق العملي، وتسهيل تبادل المعرفة المالية بين رواد الأعمال المبتدئين والخبراء في الشرق الأوسط",
  about_values_title: "قيمنا (Values)",
  about_values_desc: "الالتزام ، الاحترافية، الابتكار، والشفافية",
} as const

const EN_CONTENT = {
  about_title_en: "About the Money Map Community",
  about_description_en:
    "We provide specialized educational content in finance and economics, connecting theoretical analysis with practical real-world application.\nJoin us to gain a deeper understanding of market movements and make more informed financial decisions.\nWe aim to build a community of analysts and people interested in economics to develop economic thinking and turn data into impactful decisions.",
  about_story_title_en: "Our Vision",
  about_story_text_en:
    "To become the leading educational community and the largest hub for developing financial skills across the Arab world and the Middle East, and the destination that shapes future leaders in finance and business.",
  about_mission_title_en: "Our Mission",
  about_mission_desc_en:
    "To build a financially aware community through innovative education and strategic training, and to empower its members with the tools needed to turn numbers into successful decisions.",
  about_vision_title_en: "Our Vision",
  about_vision_desc_en:
    "To become the leading educational community and the largest hub for developing financial skills across the Arab world and the Middle East, and the destination that shapes future leaders in finance and business.",
  about_goals_title_en: "Our Goals",
  about_goals_desc_en:
    "To create a motivating learning environment that combines academic foundations with practical application, and to facilitate financial knowledge exchange between aspiring entrepreneurs and experts across the Middle East.",
  about_values_title_en: "Our Values",
  about_values_desc_en: "Commitment, professionalism, innovation, and transparency.",
} as const

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ subdomain: "money-map" }, { slug: "money-map" }, { domain: { contains: "money-map" } }],
    },
    select: { id: true, subdomain: true, siteContent: true },
  })

  if (!tenant) throw new Error("money-map tenant not found")

  const current = tenant.siteContent && String(tenant.siteContent).trim()
    ? JSON.parse(String(tenant.siteContent))
    : {}

  const merged = {
    ...current,
    ...AR_CONTENT,
    ...EN_CONTENT,
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { siteContent: JSON.stringify(merged) },
  })

  console.log(`Seeded Arabic + English About content for tenant: ${tenant.subdomain}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
