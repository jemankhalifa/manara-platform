import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isManaraInstituteTenantHost(hostname: string): boolean {
  return (hostname || "").toLowerCase().includes("manara-institute.")
}

export function isManaraInstituteTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("manara institute") ||
    bn.includes("manara-institute") ||
    bn.includes("manarainstitute") ||
    sn.includes("manara institute") ||
    sn.includes("manara-institute") ||
    blob.includes("manarainstitute")
  )
}

/** Default homepage instructors block (AR/EN) when tenant is Manara Institute — programming & technology focus. */
export const MANARA_INSTRUCTORS_SECTION_COPY = {
  ar: {
    title: "المدربون الخبراء",
    headline: "تعلم من خبراء البرمجة وتقنيات الحوسبة",
    lead: "مسارات عملية في تطوير البرمجيات، الذكاء الاصطناعي، والحوسبة السحابية والأمنية.",
  },
  en: {
    title: "Expert Instructors",
    headline: "Learn from experts in programming and computing technology",
    lead: "Practical tracks in software development, AI, cloud, and security.",
  },
} as const

/** Courses listing hero subtitle fallback when siteContent hero fields are empty. */
export const MANARA_COURSES_HERO_SUBTITLE = {
  ar: "اكتشف مكتبتنا من الدورات المتخصصة في البرمجة وتقنية المعلومات",
  en: "Discover our library of courses focused on programming and information technology",
} as const

/** About page trainers section eyebrow (replaces clinical/dental framing). */
export const MANARA_ABOUT_TRAINERS_BADGE = {
  ar: "الفريق الأكاديمي والتقني",
  en: "Academic & Technical Faculty",
} as const

/** `/instructors` listing hero paragraph (replaces generic mechanics/French placeholder). */
export const MANARA_INSTRUCTORS_LISTING_SUBTITLE = {
  ar: "خبراء في البرمجة وتقنية المعلومات يقدّمون مسارات عملية ومشاريع مستوحاة من بيئات العمل الحقيقية.",
  en: "Programming and IT experts who teach hands-on tracks and projects drawn from real industry practice.",
} as const

/** Join-team / instructor application form on `/instructors` (Manara only). */
export const MANARA_INSTRUCTOR_APPLICATION_FORM = {
  ar: {
    badge: "انضم إلى فريق المنارة",
    title: "سجّل كمدرب في معهد المنارة",
    subtitle:
      "إذا كنت خبيراً في البرمجة أو تقنية المعلومات وترغب في تدريس مسارات عملية، املأ النموذج وسيتواصل معك فريقنا.",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف / واتساب",
    specialization: "مجال التخصص",
    specializationPlaceholder: "مثال: تطوير الويب، الذكاء الاصطناعي، الأمن السيبراني",
    experience: "سنوات الخبرة",
    experiencePlaceholder: "مثال: 5+ سنوات",
    portfolio: "رابط LinkedIn أو معرض الأعمال (اختياري)",
    message: "لماذا ترغب في الانضمام؟",
    messagePlaceholder: "أخبرنا عن خبرتك التدريسية أو المهنية وما ترغب في تقديمه للطلاب...",
    submit: "إرسال الطلب",
    sending: "جاري الإرسال...",
    success: "تم استلام طلبك بنجاح. سيتواصل معك فريق المنارة قريباً.",
    error: "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.",
    required: "يرجى تعبئة جميع الحقول المطلوبة",
  },
  en: {
    badge: "Join the Manara Team",
    title: "Apply to Teach at Manara Institute",
    subtitle:
      "If you are an expert in programming or IT and want to teach hands-on tracks, fill out the form and our team will reach out.",
    name: "Full name",
    email: "Email address",
    phone: "Phone / WhatsApp",
    specialization: "Area of expertise",
    specializationPlaceholder: "e.g. Web Development, AI, Cybersecurity",
    experience: "Years of experience",
    experiencePlaceholder: "e.g. 5+ years",
    portfolio: "LinkedIn or portfolio URL (optional)",
    message: "Why do you want to join?",
    messagePlaceholder:
      "Tell us about your teaching or industry experience and what you would like to offer students...",
    submit: "Submit application",
    sending: "Submitting...",
    success: "Your application was received. The Manara team will contact you soon.",
    error: "Failed to submit. Please try again.",
    required: "Please complete all required fields",
  },
} as const
