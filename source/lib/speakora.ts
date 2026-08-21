import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { isSpeakoraTenant } from "@/lib/is-speakora-tenant"

export const SPEAKORA_COLORS = {
  forest: "#042C24",
  emerald: "#28A745",
  gold: "#FFC107",
  teal: "#1A6B6B",
  purple: "#5B2C6F",
  lightGray: "#F5F7F5",
  footer: "#021A15",
} as const

export const SPEAKORA_SEO = {
  title: "Speakora | تعلّم الإنجليزية بثقة",
  description:
    "منصة Speakora لتعليم اللغة الإنجليزية — كورسات محادثة، قواعد، قراءة وكتابة، وإنجليزية الأعمال مع متابعة شخصية ومنهج معتمد.",
  titleEn: "Speakora | Learn English with Confidence",
  descriptionEn:
    "Speakora English learning platform — conversation, grammar, reading & writing, and business English with certified curriculum.",
}

export function getSpeakoraSeo(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null,
  language?: string | null,
): { title: string; description: string } | null {
  const cfg = {
    business_name: businessName || undefined,
    siteContent: { site_name: siteName || undefined },
  }
  if (!isSpeakoraTenant(cfg, host || undefined)) return null
  const isAr = !language || language.startsWith("ar")
  return {
    title: isAr ? SPEAKORA_SEO.title : SPEAKORA_SEO.titleEn,
    description: isAr ? SPEAKORA_SEO.description : SPEAKORA_SEO.descriptionEn,
  }
}

export type SpeakoraValueProp = {
  icon: string
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
}

export type SpeakoraWhyIcon = {
  icon: string
  label_ar: string
  label_en: string
  desc_ar?: string
  desc_en?: string
}

export type SpeakoraCourseCardConfig = {
  course_id?: string
  category_slug?: string
  title_ar?: string
  title_en?: string
  color?: string
  icon?: string
  bullets_ar?: string[]
  bullets_en?: string[]
  level_ar?: string
  level_en?: string
  order?: number
}

export type SpeakoraMergedCourseCard = {
  id: string
  title: string
  href: string
  color: string
  icon: string
  bullets: string[]
  level: string
}

export type SpeakoraSocialProof = {
  rating_text_ar?: string
  rating_text_en?: string
  avatar_urls?: string[]
}

export type SpeakoraCredential = {
  label_ar: string
  label_en: string
  sub_label_ar?: string
  sub_label_en?: string
}

const DEFAULT_VALUE_PROPS: SpeakoraValueProp[] = [
  {
    icon: "graduation-cap",
    title_ar: "مدرسة معتمدة",
    title_en: "Certified School",
    desc_ar: "تعليم إنجليزي بمعايير دولية",
    desc_en: "English education to international standards",
  },
  {
    icon: "users",
    title_ar: "متابعة شخصية",
    title_en: "Personal Follow-up",
    desc_ar: "دعم مستمر لكل طالب",
    desc_en: "Ongoing support for every learner",
  },
  {
    icon: "calendar",
    title_ar: "مرونة في المواعيد",
    title_en: "Flexible Scheduling",
    desc_ar: "جدول يناسب وقتك",
    desc_en: "A schedule that fits your life",
  },
  {
    icon: "shield",
    title_ar: "منهج معتمد",
    title_en: "Certified Curriculum",
    desc_ar: "محتوى منظم وموثوق",
    desc_en: "Structured, trusted content",
  },
]

const DEFAULT_WHY_ICONS: SpeakoraWhyIcon[] = [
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
]

export const SPEAKORA_COURSE_CARD_PALETTE: SpeakoraCourseCardConfig[] = [
  {
    color: "#001f1a",
    icon: "headphones",
    title_ar: "المحادثة",
    title_en: "Conversation",
    bullets_ar: ["تطوير الطلاقة", "جلسات تفاعلية", "تصحيح النطق"],
    level_ar: "جميع المستويات",
  },
  {
    color: "#1c6b6b",
    icon: "book-open",
    title_ar: "قواعد اللغة",
    title_en: "Language Rules",
    bullets_ar: ["أساسيات القواعد", "تمارين عملية", "مراجعات دورية"],
    level_ar: "مبتدئ - متقدم",
  },
  {
    color: "#002b23",
    icon: "pen-line",
    title_ar: "القراءة والكتابة",
    title_en: "Reading & Writing",
    bullets_ar: ["مهارات أكاديمية", "مفردات غنية", "تعبير واضح"],
    level_ar: "مبتدئ - متقدم",
  },
  {
    color: "#5e2d6b",
    icon: "briefcase",
    title_ar: "إنجليزية الأعمال",
    title_en: "Business English",
    bullets_ar: ["لغة مهنية", "عروض تقديمية", "مراسلات عمل"],
    level_ar: "متوسط - متقدم",
  },
]

const DEFAULT_COURSE_CARDS = SPEAKORA_COURSE_CARD_PALETTE

const DEFAULT_CREDENTIALS: SpeakoraCredential[] = [
  { label_ar: "CELTA", label_en: "CELTA", sub_label_ar: "Grade B", sub_label_en: "Grade B" },
  { label_ar: "IELTS", label_en: "IELTS", sub_label_ar: "Certificate", sub_label_en: "Certificate" },
  {
    label_ar: "ليسانس آداب",
    label_en: "BA English Literature",
    sub_label_ar: "قسم الشعبة الإنجليزية وأدابها",
    sub_label_en: "English Language & Literature",
  },
]

export const SPEAKORA_SITE_CONTENT_DEFAULTS: Record<string, string> = {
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
  speakora_why_title: "لماذا تختار Speakora؟",
  speakora_why_title_en: "Why choose Speakora?",
  about_title: "نبذة عن المدرّسة",
  about_title_en: "About the Teacher",
  speakora_about_subtitle_ar: "تعليم من شخص يفهم رحلتك",
  speakora_about_subtitle_en: "Teaching from someone who understands your journey",
  testimonials_title: "ماذا يقول طلابنا",
  testimonials_title_en: "What our students say",
  cta_title: "ابدأ رحلتك الآن",
  cta_title_en: "Start your journey now",
  cta_subtitle: "احجز حصتك الأولى وابدأ في تطوير لغتك الإنجليزية بثقة.",
  cta_subtitle_en: "Book your first session and start building your English with confidence.",
  cta_button: "احجز الآن",
  cta_button_en: "Book now",
  speakora_cta_trial_ar: "حصة تجريبية متاحة",
  speakora_cta_trial_en: "Trial session available",
  footer_description:
    "Speakora منصة عربية لتعليم اللغة الإنجليزية بثقة — كورسات تفاعلية، متابعة شخصية، ومنهج معتمد.",
  footer_description_en:
    "Speakora is your trusted English learning platform — interactive courses, personal follow-up, and certified curriculum.",
  speakora_cambridge_label_ar: "معتمد من",
  speakora_cambridge_label_en: "Certified by",
}

function parseJsonArray<T>(raw: string | undefined, fallback: T[]): T[] {
  if (!raw?.trim()) return fallback
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as T[]
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { cards?: unknown }).cards)) {
      return (parsed as { cards: T[] }).cards
    }
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown }).items)) {
      return (parsed as { items: T[] }).items
    }
  } catch {
    // fall through
  }
  return fallback
}

export function parseSpeakoraValuePropsJson(raw?: string): SpeakoraValueProp[] {
  return parseJsonArray(raw, DEFAULT_VALUE_PROPS)
}

export function parseSpeakoraWhyIconsJson(raw?: string): SpeakoraWhyIcon[] {
  return parseJsonArray(raw, DEFAULT_WHY_ICONS)
}

export function parseSpeakoraCourseCardsJson(raw?: string): SpeakoraCourseCardConfig[] {
  if (!raw?.trim()) return DEFAULT_COURSE_CARDS
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { cards?: unknown }).cards)) {
      const cards = (parsed as { cards: SpeakoraCourseCardConfig[] }).cards
      return [...cards].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    }
  } catch {
    // fall through
  }
  const cards = parseJsonArray<SpeakoraCourseCardConfig>(raw, DEFAULT_COURSE_CARDS)
  return [...cards].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

/** Per-course style overrides from admin — never used as standalone marketing cards. */
export function parseSpeakoraCourseCardOverrides(raw?: string): SpeakoraCourseCardConfig[] {
  return parseSpeakoraCourseCardsJson(raw).filter((card) => Boolean(card.course_id?.trim()))
}

/** Ordered course IDs for the Speakora homepage (admin-controlled). */
export function parseSpeakoraHomeCourseOrder(raw?: string): string[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map((id) => String(id).trim()).filter(Boolean)
    }
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { order?: unknown }).order)) {
      return (parsed as { order: unknown[] }).order
        .map((id) => String(id).trim())
        .filter(Boolean)
    }
  } catch {
    // fall through
  }
  return []
}

/** Apply admin homepage order; when order is set, only those published courses are shown. */
export function orderSpeakoraPublishedCourses(
  courses: SpeakoraPublishedCourse[],
  orderIds: string[],
): SpeakoraPublishedCourse[] {
  if (!orderIds.length) return courses
  const byId = new Map(courses.map((c) => [c.id, c]))
  return orderIds
    .map((id) => byId.get(id))
    .filter((c): c is SpeakoraPublishedCourse => Boolean(c))
}

export function parseSpeakoraSocialProofJson(raw?: string): SpeakoraSocialProof {
  if (!raw?.trim()) {
    return {
      rating_text_ar: "4.9 - أكثر من 2,500 طالب",
      rating_text_en: "4.9 - 2,500+ students",
      avatar_urls: [],
    }
  }
  try {
    return JSON.parse(raw) as SpeakoraSocialProof
  } catch {
    return { rating_text_ar: "4.9 - أكثر من 2,500 طالب", rating_text_en: "4.9 - 2,500+ students" }
  }
}

export function parseSpeakoraCredentialsJson(raw?: string): SpeakoraCredential[] {
  return parseJsonArray(raw, DEFAULT_CREDENTIALS)
}

export type ApiCourseLike = {
  id: string
  slug?: string
  titleAr?: string
  titleEn?: string
  title?: string
  category?: string | { slug?: string }
}

export type SpeakoraPublishedCourse = ApiCourseLike & {
  description?: string
  descriptionAr?: string
  learningOutcomes?: string
  learningOutcomesAr?: string
  level?: string
  ageLabel?: string
  lessonsCount?: number
  chaptersCount?: number
}

const SPEAKORA_LEVEL_LABELS_AR: Record<string, string> = {
  beginner: "مبتدئ",
  intermediate: "متوسط",
  advanced: "متقدم",
  all: "جميع المستويات",
  "all levels": "جميع المستويات",
}

const SPEAKORA_LEVEL_LABELS_EN: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  all: "All levels",
  "all levels": "All levels",
}

function splitSpeakoraBullets(text: string): string[] {
  return text
    .split(/\n|•|·|،|,|؛|;/)
    .map((s) => s.trim().replace(/^[-–—]\s*/, ""))
    .filter((s) => s.length > 2)
}

function extractSpeakoraCourseBullets(
  course: SpeakoraPublishedCourse,
  isAr: boolean,
  fallback: string[],
): string[] {
  const outcomes = isAr ? course.learningOutcomesAr || course.learningOutcomes : course.learningOutcomes || course.learningOutcomesAr
  if (outcomes?.trim()) {
    const parts = splitSpeakoraBullets(outcomes)
    if (parts.length) return parts.slice(0, 3)
  }
  const desc = isAr ? course.descriptionAr || course.description : course.description || course.descriptionAr
  if (desc?.trim()) {
    const parts = splitSpeakoraBullets(desc)
    if (parts.length) return parts.slice(0, 3)
  }
  const lessonCount = Number(course.lessonsCount ?? course.chaptersCount ?? 0)
  if (lessonCount > 0) {
    return isAr
      ? [`${lessonCount} درس تفاعلي`, "محتوى منظم خطوة بخطوة", "متابعة وتقييم مستمر"]
      : [`${lessonCount} interactive lessons`, "Step-by-step structured content", "Ongoing feedback"]
  }
  return fallback.slice(0, 3)
}

export function formatSpeakoraCourseLevel(
  course: Pick<SpeakoraPublishedCourse, "level" | "ageLabel">,
  isAr: boolean,
): string {
  const age = (course.ageLabel || "").trim()
  if (age) return age
  const raw = (course.level || "").trim().toLowerCase()
  if (!raw) return ""
  const labels = isAr ? SPEAKORA_LEVEL_LABELS_AR : SPEAKORA_LEVEL_LABELS_EN
  return labels[raw] || course.level || ""
}

function speakoraCourseHref(course: SpeakoraPublishedCourse): string {
  const slug = (course.slug || "").trim()
  return slug ? `/courses/${slug}` : `/courses/${course.id}`
}

/** Static marketing cards when no published courses exist yet. */
export function buildSpeakoraStaticCourseCards(isAr: boolean): SpeakoraMergedCourseCard[] {
  return DEFAULT_COURSE_CARDS.map((card, index) => ({
    id: `static-${index}`,
    title: (isAr ? card.title_ar : card.title_en) || "",
    href: "/courses",
    color: card.color || SPEAKORA_COLORS.forest,
    icon: card.icon || "book-open",
    bullets: (isAr ? card.bullets_ar : card.bullets_en) || [],
    level: (isAr ? card.level_ar : card.level_en) || "",
  }))
}

/** Admin-published courses with mockup card styling; optional per-course admin overrides. */
export function buildSpeakoraCourseCardsFromPublished(
  publishedCourses: SpeakoraPublishedCourse[],
  configCards: SpeakoraCourseCardConfig[],
  isAr: boolean,
  homepageOrderIds: string[] = [],
): SpeakoraMergedCourseCard[] {
  const orderedCourses = orderSpeakoraPublishedCourses(publishedCourses, homepageOrderIds)
  if (!orderedCourses.length) return []

  const configByCourseId = new Map(
    configCards.filter((c) => c.course_id).map((c) => [c.course_id!, c]),
  )

  return orderedCourses.map((course, index) => {
    const overlay = configByCourseId.get(course.id)
    const style = DEFAULT_COURSE_CARDS[index % DEFAULT_COURSE_CARDS.length]

    const title =
      (isAr ? overlay?.title_ar : overlay?.title_en) ||
      (isAr ? course.titleAr || course.title : course.titleEn || course.title || course.titleAr) ||
      ""

    const bullets =
      (isAr ? overlay?.bullets_ar : overlay?.bullets_en)?.filter(Boolean) ||
      extractSpeakoraCourseBullets(course, isAr, style.bullets_ar || [])

    const level =
      (isAr ? overlay?.level_ar : overlay?.level_en) ||
      formatSpeakoraCourseLevel(course, isAr) ||
      (isAr ? style.level_ar : style.level_en) ||
      ""

    return {
      id: course.id,
      title,
      href: speakoraCourseHref(course),
      color: overlay?.color || style.color || SPEAKORA_COLORS.forest,
      icon: overlay?.icon || style.icon || "book-open",
      bullets: Array.isArray(bullets) ? bullets.filter(Boolean).slice(0, 3) : [],
      level,
    }
  })
}

/** @deprecated Use buildSpeakoraCourseCardsFromPublished */
export function mergeSpeakoraCourseCards(
  configCards: SpeakoraCourseCardConfig[],
  apiCourses: ApiCourseLike[],
  isAr: boolean,
): SpeakoraMergedCourseCard[] {
  return buildSpeakoraCourseCardsFromPublished(
    apiCourses as SpeakoraPublishedCourse[],
    configCards,
    isAr,
  )
}

export function getSpeakoraHeroImage(siteContent?: Record<string, string>): string {
  const direct = (siteContent?.hero_image || "").trim()
  if (direct) return direct
  const raw = siteContent?.hero_images_json
  if (!raw?.trim()) return ""
  try {
    const arr = JSON.parse(raw)
    if (Array.isArray(arr) && typeof arr[0] === "string") return arr[0]
  } catch {
    // ignore
  }
  return ""
}
