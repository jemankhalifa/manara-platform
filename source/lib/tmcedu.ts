/** TMC Edu tenant helpers — tmcedu-com.e.anmka.com only. */

import type { PageBuilderBlock, PageBuilderConfig } from "@/lib/tenant-theme"
import { TMCEDU_STUDENT_PROJECTS_DATA } from "@/lib/tmcedu-student-projects-data"

export const TMCEDU_SUBDOMAIN = "tmcedu-com"

/** Technology Makers Club horizontal brand image (TMC logo). */
export const TMCEDU_BRAND_IMAGE = "/tmcedu/tmc-technology-makers-club.jpeg"

/** Navbar / header brand lockup. */
export const TMCEDU_BRAND_LOCKUP = TMCEDU_BRAND_IMAGE

/** Footer brand lockup (transparent background). */
export const TMCEDU_FOOTER_BRAND_LOCKUP = "/tmcedu/tmc-brand-footer.png"

/**
 * Login/register brand lockup — same Technology Makers Club image as the
 * workshop promo (tmcedu-com auth pages only; not navbar/footer).
 */
export const TMCEDU_LOGIN_BRAND_IMAGE = TMCEDU_BRAND_IMAGE
/** Intrinsic aspect (width / height) of the auth brand lockup (1173×409). */
export const TMCEDU_LOGIN_BRAND_ASPECT = 1173 / 409

/** Login page hero title — tmcedu-com /login only (not navbar/footer/site name). */
export const TMCEDU_LOGIN_BRAND_TITLE = "TmcMakers.com"

/** Resolved login brand title: tenant siteContent override, then TMC Edu default. */
export function getTmceduLoginBrandTitle(
  siteContent?: Record<string, string | undefined> | null,
): string {
  const fromDb = String(siteContent?.login_brand_title || "").trim()
  return fromDb || TMCEDU_LOGIN_BRAND_TITLE
}

/** Free workshop booking promo panel image. */
export const TMCEDU_WORKSHOP_PROMO_IMAGE = TMCEDU_BRAND_IMAGE

/** @deprecated Use TMCEDU_BRAND_LOCKUP — kept for older imports. */
export const TMCEDU_LOGO = TMCEDU_BRAND_IMAGE

/** Cropped monitor icon from the official logo. */
export const TMCEDU_ICON = "/tmcedu/tmc-edu-icon.png"

export const TMCEDU_COLORS = {
  navy: "#0a1628",
  navyDeep: "#06101f",
  footerBg: "#1a1a2e",
  cyan: "#21aee6",
  cyanLight: "#5ec9f0",
} as const

/** Login page background — lighter tenant-blue gradient (tmcedu-com /login only). */
export const TMCEDU_LOGIN_BACKGROUND = {
  base: "linear-gradient(155deg, #b8e8f9 0%, #7dd3ef 38%, #21aee6 100%)",
  mesh:
    "radial-gradient(ellipse 85% 65% at 18% 42%, rgba(255, 255, 255, 0.45) 0%, transparent 55%), radial-gradient(ellipse 70% 55% at 82% 28%, rgba(33, 174, 230, 0.35) 0%, transparent 50%), radial-gradient(ellipse 55% 45% at 50% 88%, rgba(94, 201, 240, 0.28) 0%, transparent 45%)",
} as const

export const TMCEDU_LOGIN_ORBS = [
  { x: "8%", y: "18%", size: 340, color: "rgba(255, 255, 255, 0.35)", delay: 0, duration: 12 },
  { x: "72%", y: "68%", size: 300, color: "rgba(33, 174, 230, 0.45)", delay: 3, duration: 14 },
  { x: "48%", y: "38%", size: 220, color: "rgba(94, 201, 240, 0.4)", delay: 6, duration: 10 },
  { x: "88%", y: "12%", size: 180, color: "rgba(255, 255, 255, 0.25)", delay: 2, duration: 16 },
] as const

/** Gradient used on the accent line of the hero title (TMC Edu only). */
export const TMCEDU_HERO_TITLE_GRADIENT =
  "linear-gradient(90deg, #f59e0b 0%, #ec4899 35%, #a855f7 60%, #21aee6 100%)"

/** Landing slug that shows Home → Success Stories block instead of CMS HTML. */
export const TMCEDU_STUDENT_PROJECTS_SLUG = "student-projects"
export const TMCEDU_ABOUT_SLUG = "about-tmc"
export const TMCEDU_CERTIFICATIONS_SLUG = "certifications"
export const TMCEDU_PROGRAMS_SLUG = "programs"

export type TmceduNavLink = {
  href: string
  labelEn: string
  labelAr: string
}

/** Fixed public navbar order for TMC Edu. */
export const TMCEDU_NAV_LINKS: TmceduNavLink[] = [
  { href: "/about-tmc", labelEn: "About Us", labelAr: "من نحن" },
  { href: "/programs", labelEn: "Programs", labelAr: "البرامج" },
  { href: "/#why-trust", labelEn: "Why Parents Trust Us", labelAr: "لماذا يثق الآباء" },
  { href: "/student-projects", labelEn: "Projects", labelAr: "المشاريع" },
  { href: "/plans", labelEn: "Packages", labelAr: "خطط الاشتراك" },
  { href: "/#testimonials", labelEn: "They Said About Us", labelAr: "قالوا عنا" },
  { href: "/certifications", labelEn: "Certifications", labelAr: "الشهادات" },
  { href: "/#faq", labelEn: "FAQ", labelAr: "الأسئلة الشائعة" },
]

/** Contact CTA — shown as a navbar button, not in the link strip. */
export const TMCEDU_CONTACT_NAV_LINK: TmceduNavLink = {
  href: "/contact",
  labelEn: "Contact Us",
  labelAr: "تواصل معنا",
}

/** Footer quick links include contact. */
export const TMCEDU_FOOTER_NAV_LINKS: TmceduNavLink[] = [
  ...TMCEDU_NAV_LINKS,
  TMCEDU_CONTACT_NAV_LINK,
]

export const TMCEDU_TERMS_SLUG = "terms-and-conditions"
export const TMCEDU_PRIVACY_SLUG = "privacy-policy"

/** Footer Company column — legal pages only. */
export const TMCEDU_FOOTER_COMPANY_LINKS: TmceduNavLink[] = [
  {
    href: `/${TMCEDU_TERMS_SLUG}`,
    labelEn: "Terms & Conditions",
    labelAr: "الشروط والأحكام",
  },
  {
    href: `/${TMCEDU_PRIVACY_SLUG}`,
    labelEn: "Privacy Policy",
    labelAr: "سياسة الخصوصية",
  },
]

/** Two-line brand tagline under the footer logo (TMC Edu only). */
export const TMCEDU_FOOTER_TAGLINE = {
  ar: { line1: "تمكين الأطفال", line2: "بمهارات المستقبل التقنية" },
  en: { line1: "Empowering children", line2: "with future-ready tech skills" },
} as const

/** Homepage section anchors used by navbar hash links. */
export const TMCEDU_HOME_SECTION_IDS = {
  whyTrust: "why-trust",
  testimonials: "testimonials",
  faq: "faq",
} as const

/** Hero social-proof student avatars (left → right). */
export const TMCEDU_HERO_STUDENT_AVATARS = [
  "/tmcedu/hero-student-1.jpeg",
  "/tmcedu/hero-student-2.jpeg",
  "/tmcedu/hero-student-3.jpeg",
] as const

/** Facebook review screenshots for the homepage testimonials carousel. */
export const TMCEDU_TESTIMONIAL_IMAGES = [
  "/tmcedu/Pictur1.png",
  "/tmcedu/Picture2.png",
  "/tmcedu/Picture3.png",
  "/tmcedu/Picture4.png",
  "/tmcedu/Picture5.png",
  "/tmcedu/Picture6.png",
  "/tmcedu/Picture8.png",
] as const

/** Testimonials section promo video. */
export const TMCEDU_TESTIMONIALS_VIDEO = "/tmcedu/tmc-testimonials.webm"

/** About Us section — "Our Story" promo video. */
export const TMCEDU_OUR_STORY_VIDEO = "/tmcedu/our-story.mp4"

/** Success Stories section — featured promo video (left column). */
export const TMCEDU_SUCCESS_STORIES_VIDEO = "/tmcedu/tmc.mp4"

/** Homepage About preview section copy (not used on /about-tmc). */
export const TMCEDU_HOME_ABOUT_PREVIEW = {
  p1Ar:
    "مؤسسة تعليمية متخصصة في تمكين جيل جديد من القادة التقنيين منذ عام 2019 بنقابة المهندسين.",
  p1En:
    "An educational institution specialized in empowering a new generation of tech leaders since 2019 at the Engineers Syndicate.",
  p2Ar:
    "نؤمن أن كل طفل قادر على الإبداع والابتكار عندما يحصل على الأدوات المناسبة.",
  p2En:
    "We believe every child can create and innovate when given the right tools.",
  p3Ar:
    "لذلك نقدم نموذج شراكة تعليمية متكامل بدعم وخبرات هندسية وتعليمية متخصصة.",
  p3En:
    "That is why we offer an integrated educational partnership model backed by specialized engineering and educational expertise.",
} as const

/** Full About page body copy for /about-tmc (Arabic primary). */
export const TMCEDU_ABOUT_PAGE_BODY = {
  ar: `نحن مؤسسة تعليمية متخصصة في إعداد الجيل القادم من المبتكـرين والمبرمجين وصُنّاع التقنية، من خلال برامج تفاعلية تجمع بين البرمجة، الذكاء الاصطناعي، الأمن السيبراني، تطوير التطبيقات، الروبوتات، وتصميم الألعاب.

منذ تأسيسنا عام 2019، نسعى إلى تمكين الأطفال واليافعين من اكتساب مهارات المستقبل وفق أحدث المعايير العالمية، من خلال بيئة تعليمية ممتعة تعتمد على التطبيق العملي، المشاريع الواقعية، والتعلم القائم على الإبداع والابتكار.

نعمل بالشراكة مع المدارس والمؤسسات التعليمية لتقديم تجارب تعليمية متكاملة تواكب رؤية المستقبل وتساعد الطلاب على تطوير مهارات التفكير النقدي، حل المشكلات، والعمل الجماعي والقيادة التقنية.

في TMC لا نعلّم البرمجة فقط، بل نبني جيلاً قادراً على الابتكار وصناعة الحلول والتنافس في الاقتصاد الرقمي العالمي.`,
  en: `We are an educational institution dedicated to preparing the next generation of innovators, programmers, and technology makers through interactive programs spanning coding, artificial intelligence, cybersecurity, app development, robotics, and game design.

Since our founding in 2019, we empower children and teens to acquire future-ready skills aligned with global standards — through an engaging learning environment built on hands-on practice, real-world projects, and creativity-driven learning.

We partner with schools and educational institutions to deliver integrated learning experiences that align with the vision of the future and help students develop critical thinking, problem-solving, teamwork, and tech leadership skills.

At TMC, we do not only teach coding — we build a generation capable of innovating, creating solutions, and competing in the global digital economy.`,
} as const

/** Our Story copy for About page (قصتنا). */
export const TMCEDU_ABOUT_STORY = {
  ar: `بدأت رحلة TMC في عام 2019 برؤية واضحة: جعل تعليم التقنية ممتعاً وملائماً للأطفال واليافعين في العالم العربي.

انطلقنا من شراكة مع نقابة المهندسين، وقدّمنا أولى برامجنا للبرمجة والروبوتات في بيئة تعليمية تفاعلية تجمع بين الخبرة الهندسية والتربوية.

مع نمو ثقة الأهالي والمدارس، وسّعنا مساراتنا لتشمل الذكاء الاصطناعي، الأمن السيبراني، تطوير التطبيقات، وتصميم الألعاب — مع التركيز دائماً على المشاريع العملية والعرض أمام الجمهور.

اليوم، نستمر في بناء مجتمع من المبتكرين الشباب، ونعمل مع شركائنا التعليميين لتقديم تجارب أونلاين وأوفلاين تواصل بين التعلم والإبداع والتأثير الحقيقي.`,
  en: `TMC's journey began in 2019 with a clear vision: make technology education fun and accessible for children and teens across the Arab world.

We launched through a partnership with the Engineers Syndicate, delivering our first coding and robotics programs in an interactive environment that blends engineering and educational expertise.

As parents and schools placed their trust in us, we expanded into AI, cybersecurity, app development, and game design — always emphasizing hands-on projects and presenting work to real audiences.

Today, we continue building a community of young innovators, working with educational partners to deliver online and offline experiences that connect learning, creativity, and real-world impact.`,
} as const

/** CMS PAGE slugs seeded for tenant admin (showInNavbar: false — nav is code-defined). */
export const TMCEDU_PAGE_SLUGS = [
  "programs",
  "student-projects",
  "schools-partnership",
  "about-tmc",
  "certifications",
  "contact",
  "parent-portal",
] as const

export function isTmceduTenantHost(host?: string | null): boolean {
  if (!host) return false
  const h = host.toLowerCase()
  return h.includes("tmcedu-com") || h.replace(/-/g, "").includes("tmceducom")
}

export function isTmceduTenant(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null
): boolean {
  if (isTmceduTenantHost(host)) return true
  const blob = `${host || ""} ${businessName || ""} ${siteName || ""}`
    .toLowerCase()
    .replace(/[\s_.]/g, "-")
  if (blob.includes("tmcedu-com") || blob.includes("tmceducom")) return true
  // Custom domains (e.g. techmakersclub.com) won't match host; brand names still do.
  const compact = blob.replace(/-/g, "")
  return compact.includes("tmcedu")
}

/** Split hero title into a white lead line + gradient accent line for TMC Edu. */
export function splitTmceduHeroTitle(
  title: string,
  highlight?: string
): { lead: string; accent: string } {
  const trimmed = title.trim()
  if (!trimmed) return { lead: "", accent: "" }

  if (highlight && trimmed.includes(highlight)) {
    const parts = trimmed.split(highlight)
    return { lead: parts[0].trim(), accent: highlight + (parts[1] || "") }
  }

  const byNewline = trimmed.split(/\n+/)
  if (byNewline.length >= 2) {
    return { lead: byNewline[0].trim(), accent: byNewline.slice(1).join(" ").trim() }
  }

  const byBa = trimmed.match(/^(.+?)(\s+بال.+)$/u)
  if (byBa) return { lead: byBa[1].trim(), accent: byBa[2].trim() }

  const byWith = trimmed.match(/^(.+?)(\s+with\s+.+)$/i)
  if (byWith) return { lead: byWith[1].trim(), accent: byWith[2].trim() }

  const words = trimmed.split(/\s+/)
  if (words.length >= 4) {
    const mid = Math.ceil(words.length / 2)
    return { lead: words.slice(0, mid).join(" "), accent: words.slice(mid).join(" ") }
  }

  return { lead: trimmed, accent: "" }
}

/** Services section (خدماتنا) learning-path infographic. */
export const TMCEDU_SERVICES_INFOGRAPHIC = "/tmcedu/services-infographic.jpeg"

/** Default 6-step learning journey for TMC Edu services section. */
export const TMCEDU_DEFAULT_SERVICES_STEPS = [
  {
    title_ar: "التسجيل",
    title_en: "Registration",
    desc_ar: "انضم إلى برامج TMC Edu وابدأ رحلتك التعليمية.",
    desc_en: "Join TMC Edu programs and start your learning journey.",
    icon: "userplus",
    sort: 1,
  },
  {
    title_ar: "تحديد المستوى",
    title_en: "Level Assessment",
    desc_ar: "نقيّم مستوى الطالب لاختيار المسار المناسب.",
    desc_en: "We assess each student's level to choose the right path.",
    icon: "barchart",
    sort: 2,
  },
  {
    title_ar: "التعلم التفاعلي",
    title_en: "Interactive Learning",
    desc_ar: "دروس أونلاين وأوفلاين تفاعلية مع أفضل المدربين.",
    desc_en: "Interactive online and offline lessons with expert instructors.",
    icon: "book",
    sort: 3,
  },
  {
    title_ar: "تنفيذ مشروع",
    title_en: "Build a Project",
    desc_ar: "تطبيق عملي للمهارات من خلال مشاريع حقيقية.",
    desc_en: "Apply skills hands-on through real-world projects.",
    icon: "code",
    sort: 4,
  },
  {
    title_ar: "عرض الإنجاز",
    title_en: "Showcase Achievement",
    desc_ar: "عرض المشاريع والإنجازات أمام الأقران والخبراء.",
    desc_en: "Present projects and achievements to peers and mentors.",
    icon: "trophy",
    sort: 5,
  },
  {
    title_ar: "الحصول على الشهادة / المشاركة في المسابقات",
    title_en: "Certificate & Competitions",
    desc_ar: "شهادات معتمدة وفرص للمشاركة في مسابقات تقنية.",
    desc_en: "Earn certificates and join technology competitions.",
    icon: "award",
    sort: 6,
  },
] as const

/** Default student project cards (iSchool-style showcase). */
export const TMCEDU_DEFAULT_STUDENT_PROJECTS = TMCEDU_STUDENT_PROJECTS_DATA

export const TMCEDU_STUDENT_PROJECT_CARD_GRADIENTS = [
  "from-indigo-600 via-violet-600 to-purple-700",
  "from-slate-800 via-blue-900 to-indigo-900",
  "from-cyan-500 via-blue-600 to-indigo-700",
  "from-amber-500 via-orange-600 to-red-600",
  "from-emerald-500 via-teal-600 to-cyan-700",
  "from-rose-500 via-pink-600 to-fuchsia-700",
  "from-lime-600 via-green-600 to-emerald-800",
] as const

export function tmceduNavLabel(link: TmceduNavLink, locale: string): string {
  return locale === "ar" ? link.labelAr : link.labelEn
}

export function isTmceduStudentProjectsSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "")
  return normalized === TMCEDU_STUDENT_PROJECTS_SLUG
}

export function isTmceduAboutSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "")
  return normalized === TMCEDU_ABOUT_SLUG
}

export function isTmceduCertificationsSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "")
  return normalized === TMCEDU_CERTIFICATIONS_SLUG
}

export function isTmceduProgramsSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "")
  return normalized === TMCEDU_PROGRAMS_SLUG
}

/** Remove internal tag from TMC Edu plan descriptions shown in the UI */
export function stripTmceduPlanTag(raw: string): string {
  return raw.replace(/__tmcedu_plan__:\w+\s*/g, "").trim()
}

export type TmceduPlanId = "accelerator" | "achiever" | "champion"

export const TMCEDU_GLOBAL_PLANS_SECTION = {
  titleAr: "حصص خاصة (مدرب واحد وطالب واحد)",
  titleEn: "Private Classes ( 1 Teacher & 1 Student )",
} as const

export const TMCEDU_PLAN_ORDER: TmceduPlanId[] = ["accelerator", "achiever", "champion"]

export function parseTmceduPlanIdFromDescription(raw?: string | null): TmceduPlanId | null {
  const match = String(raw || "").match(/__tmcedu_plan__:(accelerator|achiever|champion)/)
  return match ? (match[1] as TmceduPlanId) : null
}

/** Split localized plan description into subtitle (header) + feature lines (checklist). */
export function parseTmceduPlanDescription(raw: string): { subtitle: string; features: string[] } {
  const cleaned = stripTmceduPlanTag(raw)
  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return { subtitle: "", features: [] }
  return { subtitle: lines[0], features: lines.slice(1) }
}

/** Default homepage section order for TMC Edu (tmcedu-com). */
export const TMCEDU_HOME_SECTION_ORDER = [
  "hero",
  "about",
  "services",
  "personal_partners",
  "student_projects",
  "global_plans",
  "testimonials",
  "faq_home",
  "cta",
] as const

/** Supported sections that may appear in saved order but are not in the default sequence. */
export const TMCEDU_HOME_SECTION_OPTIONAL = ["success_stories"] as const

export type TmceduHomeSectionId =
  | (typeof TMCEDU_HOME_SECTION_ORDER)[number]
  | (typeof TMCEDU_HOME_SECTION_OPTIONAL)[number]

const TMCEDU_HOME_SECTION_ALLOWED = new Set<string>([
  ...TMCEDU_HOME_SECTION_ORDER,
  ...TMCEDU_HOME_SECTION_OPTIONAL,
])

export function parseTmceduHomeSectionOrder(raw?: string | string[] | null): TmceduHomeSectionId[] {
  if (Array.isArray(raw)) {
    const filtered = raw.filter(
      (id): id is TmceduHomeSectionId =>
        typeof id === "string" && TMCEDU_HOME_SECTION_ALLOWED.has(id),
    )
    return filtered.length > 0 ? filtered : [...TMCEDU_HOME_SECTION_ORDER]
  }
  if (!raw?.trim()) return [...TMCEDU_HOME_SECTION_ORDER]
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return [...TMCEDU_HOME_SECTION_ORDER]
    const filtered = parsed.filter(
      (id): id is TmceduHomeSectionId =>
        typeof id === "string" && TMCEDU_HOME_SECTION_ALLOWED.has(id),
    )
    return filtered.length > 0 ? filtered : [...TMCEDU_HOME_SECTION_ORDER]
  } catch {
    return [...TMCEDU_HOME_SECTION_ORDER]
  }
}

/** Success Stories block from page builder (Admin → Settings → Home Page). */
export function getHomeSuccessStoriesBlock(
  pageBuilderConfig?: PageBuilderConfig | null
): PageBuilderBlock | null {
  const blocks = pageBuilderConfig?.pages?.home?.blocks
  if (!Array.isArray(blocks)) return null
  const block = blocks.find((b) => b && b.type === "successStories" && b.enabled !== false)
  return block ?? null
}

export type TmceduSocialProof = {
  rating_text_ar?: string
  rating_text_en?: string
  avatar_urls?: string[]
}

export function parseTmceduSocialProofJson(raw?: string | null): TmceduSocialProof {
  if (!raw?.trim()) {
    return {
      rating_text_ar: "موثوق من أكثر من 10,000 طالب حول العالم",
      rating_text_en: "Trusted by 10,000+ students worldwide",
      avatar_urls: [],
    }
  }
  try {
    return JSON.parse(raw) as TmceduSocialProof
  } catch {
    return {
      rating_text_ar: "موثوق من أكثر من 10,000 طالب حول العالم",
      rating_text_en: "Trusted by 10,000+ students worldwide",
    }
  }
}
