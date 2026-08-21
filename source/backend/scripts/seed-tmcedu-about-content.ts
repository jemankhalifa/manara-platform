/**
 * Seeds TMC Edu (tmcedu-com) About Us homepage / CMS copy.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"

const ABOUT_CONTENT_AR = {
  about_title: "من نحن",
  about_page_badge: "من نحن",
  about_page_hero_title: "تعليم مهارات المستقبل للأطفال",
  about_page_hero_subtitle:
    "دروس أونلاين وأوفلاين مع أفضل مدربي البرمجة في العالم",
  about_description:
    "نحن مؤسسة تعليمية متخصصة في إعداد الجيل القادم من المبتكـرين والمبرمجين وصُنّاع التقنية، من خلال برامج تفاعلية تجمع بين البرمجة، الذكاء الاصطناعي، الأمن السيبراني، تطوير التطبيقات، الروبوتات، وتصميم الألعاب.\n\nمنذ تأسيسنا عام 2019، نسعى إلى تمكين الأطفال واليافعين من اكتساب مهارات المستقبل وفق أحدث المعايير العالمية، من خلال بيئة تعليمية ممتعة تعتمد على التطبيق العملي، المشاريع الواقعية، والتعلم القائم على الإبداع والابتكار.\n\nنعمل بالشراكة مع المدارس والمؤسسات التعليمية لتقديم تجارب تعليمية متكاملة تواكب رؤية المستقبل وتساعد الطلاب على تطوير مهارات التفكير النقدي، حل المشكلات، والعمل الجماعي والقيادة التقنية.\n\nفي TMC لا نعلّم البرمجة فقط، بل نبني جيلاً قادراً على الابتكار وصناعة الحلول والتنافس في الاقتصاد الرقمي العالمي.",
  about_story_title: "قصتنا",
  about_story_text:
    "بدأت رحلة TMC في عام 2019 برؤية واضحة: جعل تعليم التقنية ممتعاً وملائماً للأطفال واليافعين في العالم العربي.\n\nانطلقنا من شراكة مع نقابة المهندسين، وقدّمنا أولى برامجنا للبرمجة والروبوتات في بيئة تعليمية تفاعلية تجمع بين الخبرة الهندسية والتربوية.\n\nمع نمو ثقة الأهالي والمدارس، وسّعنا مساراتنا لتشمل الذكاء الاصطناعي، الأمن السيبراني، تطوير التطبيقات، وتصميم الألعاب — مع التركيز دائماً على المشاريع العملية والعرض أمام الجمهور.\n\nاليوم، نستمر في بناء مجتمع من المبتكرين الشباب، ونعمل مع شركائنا التعليميين لتقديم تجارب أونلاين وأوفلاين تواصل بين التعلم والإبداع والتأثير الحقيقي.",
  about_vision_title: "رؤيتنا",
  about_vision_desc:
    "نسعى لنصبح المنصة العربية الرائدة لتعليم مهارات المستقبل للأطفال.",
  about_mission_title: "رسالتنا",
  about_mission_desc:
    "تمكين الأطفال من بناء مستقبلهم من خلال طرق مبتكرة وبرامج عملية ومشاريع حقيقية، حيث نقوم بتدريس الذكاء الاصطناعي والأمن السيبراني وتطوير التطبيقات والألعاب، وغير ذلك من التكنولوجيا الحديثة.",
  about_values_title: "قيمنا",
  about_values_desc: "الإبداع، الابتكار، الجودة، والتميز في التعليم التقني للأطفال.",
  about_goals_title: "أهدافنا",
  about_goals_desc:
    "بناء جيل واعٍ تقنيًا من خلال مناهج معتمدة دوليًا وبرامج عملية تلبي احتياجات المستقبل.",
}

const ABOUT_CONTENT_EN = {
  about_title_en: "About Us",
  about_page_badge_en: "About Us",
  about_page_hero_title_en: "Future Skills Education for Kids",
  about_page_hero_subtitle_en:
    "Online and offline lessons with world-class coding instructors",
  about_description_en:
    "We are an educational institution dedicated to preparing the next generation of innovators, programmers, and technology makers through interactive programs spanning coding, artificial intelligence, cybersecurity, app development, robotics, and game design.\n\nSince our founding in 2019, we empower children and teens to acquire future-ready skills aligned with global standards — through an engaging learning environment built on hands-on practice, real-world projects, and creativity-driven learning.\n\nWe partner with schools and educational institutions to deliver integrated learning experiences that align with the vision of the future and help students develop critical thinking, problem-solving, teamwork, and tech leadership skills.\n\nAt TMC, we do not only teach coding — we build a generation capable of innovating, creating solutions, and competing in the global digital economy.",
  about_story_title_en: "Our Story",
  about_story_text_en:
    "TMC's journey began in 2019 with a clear vision: make technology education fun and accessible for children and teens across the Arab world.\n\nWe launched through a partnership with the Engineers Syndicate, delivering our first coding and robotics programs in an interactive environment that blends engineering and educational expertise.\n\nAs parents and schools placed their trust in us, we expanded into AI, cybersecurity, app development, and game design — always emphasizing hands-on projects and presenting work to real audiences.\n\nToday, we continue building a community of young innovators, working with educational partners to deliver online and offline experiences that connect learning, creativity, and real-world impact.",
  about_vision_title_en: "Our Vision",
  about_vision_desc_en:
    "To become the leading Arabic platform for teaching future skills to children.",
  about_mission_title_en: "Our Mission",
  about_mission_desc_en:
    "Empower children to build their future through innovative methods, hands-on programs, and real projects — teaching AI, cybersecurity, app and game development, and other modern technologies.",
  about_values_title_en: "Our Values",
  about_values_desc_en: "Creativity, innovation, quality, and excellence in tech education for kids.",
  about_goals_title_en: "Our Goals",
  about_goals_desc_en:
    "Build a tech-aware generation through internationally accredited curricula and practical programs for the future.",
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  let siteContent: Record<string, string> = {}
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

  let pageConfig: Record<string, boolean> = {}
  try {
    pageConfig = JSON.parse(tenant.pageConfig || "{}")
  } catch {
    pageConfig = {}
  }

  const mergedSiteContent = {
    ...siteContent,
    ...ABOUT_CONTENT_AR,
    ...ABOUT_CONTENT_EN,
  }

  const mergedSectionConfig = {
    ...sectionConfig,
    about: true,
  }

  const mergedPageConfig = {
    ...pageConfig,
    about: true,
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify(mergedSiteContent),
      sectionConfig: JSON.stringify(mergedSectionConfig),
      pageConfig: JSON.stringify(mergedPageConfig),
    },
  })

  const aboutPage = await prisma.content.findFirst({
    where: { tenantId: tenant.id, slug: "about-tmc", type: "PAGE" },
    select: { id: true },
  })
  if (aboutPage) {
    await prisma.content.update({
      where: { id: aboutPage.id },
      data: {
        title: "About TMC",
        titleAr: "عن TMC",
        status: "published",
      },
    })
  }

  console.log(`Seeded About Us content for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
  console.log("- siteContent: about_title, about_description, mission, vision, …")
  console.log("- sectionConfig.about: true")
  console.log("- pageConfig.about: true")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
