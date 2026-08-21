/**
 * Applies Speakora homepage theme, section toggles, and default site copy.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const SUBDOMAIN = "speakora"

const THEME = {
  primary_color: "#28A745",
  secondary_color: "#042C24",
  header_bg: "#ffffff",
  header_text: "#042C24",
  footer_bg: "#021A15",
  footer_text: "#ffffff",
  body_bg: "#ffffff",
  body_text: "#042C24",
  accent_color: "#FFC107",
  button_bg: "#28A745",
  button_text: "#ffffff",
  link_color: "#28A745",
  sidebar_bg: "#042C24",
  sidebar_text: "#ffffff",
  arabic_font: "Cairo",
  english_font: "Inter",
}

const SECTION_CONFIG = {
  hero: false,
  categories: false,
  latest_products: false,
  partners: false,
  services: false,
  personal_partners: false,
  corporate_partners: false,
  features: false,
  courses: false,
  instructors: false,
  about: false,
  testimonials: true,
  cta: false,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
}

const PAGE_CONFIG = {
  home: true,
  courses: true,
  store: false,
  about: true,
  contact: true,
  community: false,
  instructors: false,
  blog: false,
  recommendations: false,
  plans: false,
}

const SITE_CONTENT_PATCH: Record<string, string> = {
  site_name: "Speakora",
  hero_badge: "تعلّم أونلاين مع مدرسة معتمدة",
  hero_badge_en: "Learn online with a certified school",
  hero_title: "طوّر لغتك الإنجليزية وتحدّث بثقة",
  hero_title_en: "Develop your English and speak with confidence",
  hero_title_highlight: "ثقة",
  hero_title_highlight_en: "confidence",
  hero_subtitle: "كورسات أونلاين تفاعلية تناسب جميع المستويات، من الصفر إلى الاحتراف.",
  hero_subtitle_en: "Interactive online courses for all levels, from zero to professional.",
  hero_cta_primary: "احجز أول درس لك",
  hero_cta_primary_en: "Book your first lesson",
  hero_cta_secondary: "تعرّف على الكورسات",
  hero_cta_secondary_en: "Learn about courses",
  courses_title: "الكورسات المتاحة",
  courses_title_en: "Available Courses",
  testimonials_title: "آراء الطلاب",
  testimonials_title_en: "What our students say",
  testimonials_subtitle: "ماذا يقول طلاب Speakora عن تجربتهم",
  testimonials_subtitle_en: "What Speakora students say about their experience",
  speakora_why_title: "لماذا تختار Speakora؟",
  speakora_why_title_en: "Why choose Speakora?",
  about_title: "نبذة عن المدرّسة",
  about_title_en: "About the Teacher",
  speakora_about_subtitle_ar: "تعليم من شخص يفهم رحلتك",
  speakora_about_subtitle_en: "Teaching from someone who understands your journey",
  about_description:
    "مدرسة لغة إنجليزية معتمدة بخبرة في تدريس جميع المستويات\n\nأؤمن أن كل طالب يستطيع التحدث بثقة مع الدعم الصحيح والطريقة المناسبة له",
  about_description_en:
    "A certified English teacher with experience teaching all levels.\n\nI believe every student can speak with confidence with the right support and the approach that suits them.",
  speakora_about_cta_ar: "تعرف على المزيد",
  speakora_about_cta_en: "Learn more",
  cta_title: "ابدأ رحلتك الآن",
  cta_title_en: "Start your journey now",
  cta_subtitle: "احجز حصتك الأولى وابدأ في تطوير لغتك الإنجليزية بثقة.",
  cta_subtitle_en: "Book your first session and start building your English with confidence.",
  cta_button: "احجز الآن",
  cta_button_en: "Book now",
  speakora_cta_trial_ar: "حصة تجريبية متاحة",
  speakora_cta_trial_en: "Trial session available",
  speakora_cta_image_url: "/speakora-cta.webp",
  speakora_cambridge_label_ar: "معتمد من",
  speakora_cambridge_label_en: "Certified by",
  copyright_text: "© 2024 Speakora. جميع الحقوق محفوظة.",
  copyright_text_en: "© 2024 Speakora. All rights reserved.",
  speakora_value_props_json: JSON.stringify([
    { icon: "graduation-cap", title_ar: "مدرسة معتمدة", title_en: "Certified School", desc_ar: "تعليم إنجليزي بمعايير دولية", desc_en: "International standards" },
    { icon: "users", title_ar: "متابعة شخصية", title_en: "Personal Follow-up", desc_ar: "دعم مستمر لكل طالب", desc_en: "Ongoing learner support" },
    { icon: "calendar", title_ar: "مرونة في المواعيد", title_en: "Flexible Scheduling", desc_ar: "جدول يناسب وقتك", desc_en: "Fits your schedule" },
    { icon: "shield", title_ar: "منهج معتمد", title_en: "Certified Curriculum", desc_ar: "محتوى منظم وموثوق", desc_en: "Structured trusted content" },
  ]),
  speakora_why_icons_json: JSON.stringify([
    {
      icon: "medal",
      label_ar: "نتائج مضمونة",
      label_en: "Guaranteed results",
      desc_ar: "خطط تعليمية لمساعدتك تحقيق أهدافك",
      desc_en: "Learning plans to help you achieve your goals",
    },
    {
      icon: "award",
      label_ar: "شهادات معتمدة",
      label_en: "Certified certificates",
      desc_ar: "شهادات حضور بعد اتمام كل دورة",
      desc_en: "Attendance certificates after completing each course",
    },
    {
      icon: "crown",
      label_ar: "معتمدة من Cambridge",
      label_en: "Cambridge certified",
      desc_ar: "شهادة CELTA Grade B",
      desc_en: "CELTA certificate Grade B",
    },
    {
      icon: "file-text",
      label_ar: "IELTS",
      label_en: "IELTS",
      desc_ar: "حاصلة على شهادة IELTS",
      desc_en: "IELTS certified",
    },
    {
      icon: "globe",
      label_ar: "خبرة في التدريس",
      label_en: "Teaching experience",
      desc_ar: "أكثر من 15 سنوات في تدريس الإنجليزية",
      desc_en: "More than 15 years teaching English",
    },
  ]),
  speakora_home_course_cards_json: JSON.stringify({
    cards: [
      { color: "#042C24", icon: "headphones", title_ar: "المحادثة", title_en: "Conversation", bullets_ar: ["تطوير الطلاقة", "جلسات تفاعلية", "تصحيح النطق"], level_ar: "جميع المستويات", order: 0 },
      { color: "#1A6B6B", icon: "book-open", title_ar: "قواعد اللغة", title_en: "Language Rules", bullets_ar: ["أساسيات القواعد", "تمارين عملية", "مراجعات دورية"], level_ar: "مبتدئ - متقدم", order: 1 },
      { color: "#042C24", icon: "pen-line", title_ar: "القراءة والكتابة", title_en: "Reading & Writing", bullets_ar: ["مهارات أكاديمية", "مفردات غنية", "تعبير واضح"], level_ar: "مبتدئ - متقدم", order: 2 },
      { color: "#5B2C6F", icon: "briefcase", title_ar: "إنجليزية الأعمال", title_en: "Business English", bullets_ar: ["لغة مهنية", "عروض تقديمية", "مراسلات عمل"], level_ar: "متوسط - متقدم", order: 3 },
    ],
  }),
  speakora_credentials_json: JSON.stringify([
    { label_ar: "CELTA", label_en: "CELTA", sub_label_ar: "Grade B", sub_label_en: "Grade B" },
    { label_ar: "IELTS", label_en: "IELTS", sub_label_ar: "Certificate", sub_label_en: "Certificate" },
    {
      label_ar: "ليسانس آداب",
      label_en: "BA English Literature",
      sub_label_ar: "قسم الشعبة الإنجليزية وأدابها",
      sub_label_en: "English Language & Literature",
    },
  ]),
  speakora_social_proof_json: JSON.stringify({
    rating_text_ar: "4.9 - أكثر من 2,500 طالب",
    rating_text_en: "4.9 - 2,500+ students",
    avatar_urls: [],
  }),
  hero_image: "/speakora-hero.webp",
  speakora_about_image_url: "/speakora-about.webp",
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
      theme: JSON.stringify(THEME),
      pageConfig: JSON.stringify(PAGE_CONFIG),
      sectionConfig: JSON.stringify(SECTION_CONFIG),
      siteContent: JSON.stringify({ ...existingSiteContent, ...SITE_CONTENT_PATCH }),
    },
  })

  console.log(`Updated Speakora homepage config for ${tenant.subdomain} (${tenant.id})`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
