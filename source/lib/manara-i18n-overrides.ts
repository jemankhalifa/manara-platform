/**
 * Manara Institute (programming / technology LMS) — replace Medex/dental/IVF/mechanics
 * copy from default i18n and scrub tenant CMS strings when they still reference other verticals.
 */

import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { isManaraInstituteTenantHost, isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

/** Strings that belong to other verticals (dental, IVF, Medex branding, wrong demo copy, etc.). */
export const MANARA_OFF_TOPIC_RE =
  /طب الأسنان|أطباء الأسنان|طبيب الأسنان|عيادات الأسنان|رعاية صحة الأسنان|\bdental\b|dentistry|odontology|\bIVF\b|embryo|embryolog|علم الأجنة|الخصوبة|\bfertility\b|ميدكس|\bMEDEX\b|\bMedex\b|خبراء ميكانيكا|ميكانيكا يتحدثون|Mechanics experts who speak French|الفرنسية ويقدمون|clinical environments|real clinical environments|advanced clinical|dental professionals|dental community|dental products|dental offers|dental skills|dental graphics|Dental Presentations|AI Dental|Dental Branding|Dental Excellence|Shop equipment|لعيادات منطقة|hands-on laboratory|laboratory experience/i

const GENERIC: Record<"ar" | "en", string> = {
  ar: "مسارات تعليمية في البرمجة، تقنية المعلومات، والذكاء الاصطناعي.",
  en: "Learning paths in programming, information technology, and AI.",
}

/** CMS fallbacks for Medex hero when `siteContent` still has another vertical’s copy. */
export const MANARA_HERO_FALLBACK = {
  ar: {
    badge: "منصة تعليمية في البرمجة والتقنية",
    title: "تعلّم تقنيات مستقبل سوق العمل",
    subtitle:
      "مسارات في البرمجة، السحابة، الأمن السيبراني، والذكاء الاصطناعي—ابدأ من مستواك وابنِ مشاريعاً واقعية.",
  },
  en: {
    badge: "Programming & technology learning",
    title: "Build skills for the modern tech workplace",
    subtitle:
      "Tracks in programming, cloud, cybersecurity, and AI—start at your level and ship real-world projects.",
  },
} as const

export const MANARA_ABOUT_COMMITMENT = {
  ar: "نؤمن أن جودة التدريب تُقاس بالجاهزية العملية داخل فرق البرمجة والمنتجات الرقمية.",
  en: "We believe training is measured by readiness to contribute confidently in real software and digital product teams.",
} as const

/** Per-translation-key overrides for `t("dotted.path")` on Manara hosts (ar/en only). */
const MANARA_I18N_BY_KEY: Record<string, { ar: string; en: string }> = {
  "nav.dentalSolutions": {
    ar: "التعلّم التقني",
    en: "Tech learning",
  },
  "hero.badge": {
    ar: "منصة تعليمية في البرمجة والتقنية",
    en: "Programming & technology learning",
  },
  "hero.titleHighlight": {
    ar: "البرمجة وتقنية المعلومات",
    en: "Programming & IT",
  },
  "hero.subtitle": {
    ar: "منصة تعليمية تركز على البرمجة، هندسة البرمجيات، والذكاء الاصطناعي—مسارات عملية ودعم مهني للمتعلمين في المنطقة.",
    en: "An educational platform focused on programming, software engineering, and AI—practical tracks and professional support for learners in the region.",
  },
  "hero.trustedByDoctors": {
    ar: "موثوق من المتعلمين",
    en: "Trusted by learners",
  },
  "features.title": { ar: "لماذا منارتك؟", en: "Why Manara?" },
  "features.sectionTitle": { ar: "شريكك في التعلّم التقني", en: "Your partner in tech learning" },
  "features.subtitle": {
    ar: "ندمج بين المحتوى العملي، المشاريع، والإرشاد المهني لدعم مسارك المهني.",
    en: "We combine practical content, projects, and mentorship to support your career path.",
  },
  "features.premiumProductsDesc": {
    ar: "مسارات تعليمية مختارة بعناية مع موارد حديثة وتحديثات مستمرة.",
    en: "Carefully curated learning tracks with modern resources and continuous updates.",
  },
  "features.qualityGuaranteeDesc": {
    ar: "محتوى يخضع لمراجعة جودة لضمان وضوح المفاهيم وتطبيقها عملياً.",
    en: "Content reviewed for clarity and practical application.",
  },
  "features.trainingWorkshopsDesc": {
    ar: "ورش عمل ومسارات عملية في البرمجة، الأمن السيبراني، والبنية التحتية بإشراف خبراء.",
    en: "Hands-on workshops and tracks in programming, cybersecurity, and infrastructure led by experts.",
  },
  "features.clientFirstDesc": {
    ar: "نضع المتعلم في مركز تجربتنا. رضاك وتقدّمك هما أولويتنا.",
    en: "Learners come first. Your progress and satisfaction are our priority.",
  },
  "features.communityFeature.desc": {
    ar: "انضم إلى مجتمع متعلمين ومهندسي برمجيات.",
    en: "Join a community of learners and software engineers.",
  },
  "bestCourses.sectionTitle": {
    ar: "التدريب المهني في البرمجة والتقنية",
    en: "Professional training in programming & technology",
  },
  "bestCourses.subtitle": {
    ar: "دورات ومسارات عملية لتعزيز مهاراتك في تطوير البرمجيات والبيانات والأمن السيبراني.",
    en: "Practical courses to grow your skills in development, data, and security.",
  },
  "instructors.subtitle": {
    ar: "تعلّم من خبراء البرمجة وتقنيات الحوسبة",
    en: "Learn from experts in programming and computing",
  },
  "testimonials.subtitle": {
    ar: "موثوق من متعلمين ومهنيين في التقنية",
    en: "Trusted by learners and tech professionals",
  },
  "footer.newsletter.title": {
    ar: "ابق على اطلاع مع أحدث الدورات",
    en: "Stay updated on new courses",
  },
  "footer.brand": { ar: "المنصة", en: "Platform" },
  "footer.brandDesc": {
    ar: "منصة تعليمية متخصصة في البرمجة وتقنية المعلومات والذكاء الاصطناعي، مع مسارات عملية ومجتمع داعم.",
    en: "An educational platform specializing in programming, IT, and AI—with practical tracks and a supportive community.",
  },
  "footer.dentalSolutions": { ar: "التعلّم التقني", en: "Tech learning" },
  "footer.stayUpdated": { ar: "ابق على اطلاع", en: "Stay updated" },
  "footer.subscribeDesc": {
    ar: "اشترك لتحصل على أحدث الدورات والعروض",
    en: "Subscribe for the latest courses and offers",
  },
  "medex.hero.badge": { ar: "مستقبل التعلّم التقني", en: "The future of tech learning" },
  "medex.hero.brand": { ar: "المنصة", en: "Platform" },
  "medex.hero.headline": {
    ar: "شريكك في التميز والتعليم في البرمجة وتقنية المعلومات.",
    en: "Your partner in excellence for programming and IT education.",
  },
  "medex.hero.subtitle": {
    ar: "مسارات عملية، مشاريع واقعية، ومجتمع مهني—منصة واحدة للمتعلمين في المنطقة.",
    en: "Hands-on tracks, real-world projects, and a professional community—all in one place.",
  },
  "medex.categories.title": { ar: "مسارات تقنية", en: "Technology tracks" },
  "medex.categories.subtitle": {
    ar: "تصفّح المسارات حسب التخصص—من البرمجة إلى البيانات والأمن.",
    en: "Browse tracks by focus—from engineering to data and security.",
  },
  "medex.categories.dentalSolutions": { ar: "البرمجة والتطوير", en: "Programming & development" },
  "medex.categories.fertility": { ar: "البيانات والتحليلات", en: "Data & analytics" },
  "categories.premiumDentalSolutions": {
    ar: "حلول تعليمية متقدمة",
    en: "Advanced learning solutions",
  },
  "categories.exploreRange": {
    ar: "استكشف مساراتنا في البرمجة، السحابة، والأمن السيبراني.",
    en: "Explore our tracks in programming, cloud, and cybersecurity.",
  },
  "about.title": { ar: "تعليم تقني رائد", en: "Leading tech education" },
  "about.subtitle": {
    ar: "شريك موثوق للمتعلمين والمهنيين في البرمجة وتقنية المعلومات.",
    en: "A trusted partner for learners and professionals in programming and IT.",
  },
  "about.aboutMedex": { ar: "عن المنصة", en: "About the platform" },
  "about.story1": {
    ar: "منصة تركز على البرمجة، هندسة البرمجيات، والذكاء الاصطناعي مع مسارات عملية ودعم مجتمعي.",
    en: "A platform focused on programming, software engineering, and AI—with practical pathways and community support.",
  },
  "about.story2": {
    ar: "نبني تجربة تعليمية حديثة تجمع بين الجودة والتطبيق العملي.",
    en: "We build a modern learning experience that combines quality with hands-on practice.",
  },
  "about.story3": {
    ar: "من الأساسيات إلى البنية السحابية والأمن—مسارات واضحة للمتعلم.",
    en: "From fundamentals to cloud and security—clear pathways for every learner.",
  },
  "about.story4": {
    ar: "برامج تدريبية وورش عمل تساعدك على مواكبة أدوات الصناعة.",
    en: "Training programs and workshops help you keep pace with industry tools.",
  },
  "about.medexGroup": { ar: "الفريق", en: "Our team" },
  "about.groupServices": {
    ar: "البرمجة، البيانات، السحابة، والأمن السيبراني",
    en: "Programming, data, cloud, and cybersecurity",
  },
  "about.goalsDesc": {
    ar: "أن نكون الوجهة الأولى للتعلّم التقني عبر الإنترنت في المنطقة.",
    en: "To become the region’s leading destination for online tech learning.",
  },
  "about.partnersDesc": {
    ar: "نتعاون مع خبراء وممارسين في الصناعة.",
    en: "We collaborate with industry practitioners and experts.",
  },
  "about.missionDesc": {
    ar: "ننقل شغفنا بالعلم والتكنولوجيا لتحقيق تميّز في التعليم التقني.",
    en: "We channel our passion for science and technology into excellent tech education.",
  },
  "about.whyChooseMedex": { ar: "لماذا تختارنا؟", en: "Why choose us?" },
  "cta.badge": { ar: "تعلّم تقني", en: "Tech learning" },
  "cta.title": { ar: "ابدأ رحلتك التقنية اليوم", en: "Start your tech learning journey today" },
  "cta.subtitle": {
    ar: "انضم إلى متعلمين يطوّرون مهاراتهم في البرمجة والبيانات والأمن.",
    en: "Join learners building skills in programming, data, and security.",
  },
  "store.description": {
    ar: "استكشف موارد ودورات تدعم مسارك التقني.",
    en: "Explore resources and courses that support your tech journey.",
  },
  "community.badge": { ar: "مجتمع المتعلمين", en: "Learner community" },
  "community.title": { ar: "مجتمع المهتمين بالتقنية", en: "Tech learning community" },
  "community.subtitle": {
    ar: "شارك تجاربك وتعلّم مع زملائك في البرمجة وتقنية المعلومات.",
    en: "Share experiences and learn with peers in programming and IT.",
  },
  "coursesPage.pageTitle": {
    ar: "استكشف الدورات التقنية",
    en: "Explore technology courses",
  },
  "coursesPage.subtitle": {
    ar: "اكتشف مكتبتنا من الدورات المتخصصة في البرمجة وتقنية المعلومات",
    en: "Discover our library of courses focused on programming and information technology",
  },
  "coursesPage.categories.presentations": { ar: "عروض برمجية", en: "Technical presentations" },
  "coursesPage.categories.ai_content": { ar: "ذكاء اصطناعي", en: "Artificial intelligence" },
  "coursesPage.categories.dental-presentations": { ar: "عروض برمجية", en: "Technical presentations" },
  "coursesPage.categories.ai-dental-content": { ar: "محتوى ذكاء اصطناعي", en: "AI content" },
  "coursesPage.categories.dental-branding": { ar: "هوية رقمية", en: "Digital branding" },
  "coursesPage.community.subtitle": {
    ar: "انضم إلى متعلمين في البرمجة والتقنية",
    en: "Join learners in programming and technology",
  },
}

export function getManaraI18nOverride(locale: "ar" | "en", key: string): string | null {
  const row = MANARA_I18N_BY_KEY[key]
  if (!row) return null
  return locale === "ar" ? row.ar : row.en
}

export function manaraTenantCleanCopy(
  raw: string | undefined,
  fallback: string,
  opts?: { host?: string; tenantCfg?: BrandSlice }
): string {
  if (raw === "") return ""
  const host = opts?.host ?? (typeof window !== "undefined" ? window.location.hostname : "")
  const active =
    Boolean(opts?.tenantCfg && isManaraInstituteTenantConfig(opts.tenantCfg)) || isManaraInstituteTenantHost(host)
  if (!active) return (raw ?? "").trim() || fallback
  const s = (raw ?? "").trim()
  if (!s || MANARA_OFF_TOPIC_RE.test(s)) return fallback
  return s
}

/** After resolving `t(key)`, replace off-topic Medex/dental strings for Manara (browser only). */
export function manaraReplaceIfOffTopic(value: string, locale: "ar" | "en"): string {
  if (typeof window === "undefined" || !isManaraInstituteTenantHost(window.location.hostname)) return value
  if (!value || typeof value !== "string") return value
  return MANARA_OFF_TOPIC_RE.test(value) ? GENERIC[locale] : value
}
