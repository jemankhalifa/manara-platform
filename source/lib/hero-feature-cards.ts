import type { HeroFeatureCard } from "@/lib/site-content-grids"

export const DEFAULT_HERO_FEATURE_CARDS: HeroFeatureCard[] = [
  {
    title_ar: "آمن وموثوق",
    title_en: "Safe & Trusted",
    desc_ar: "منصة آمنة لدعم رحلتك التعليمية.",
    desc_en: "A secure platform for your learning journey.",
    icon: "shield",
    enabled: true,
    sort: 0,
  },
  {
    title_ar: "مجتمع داعم",
    title_en: "Supportive Community",
    desc_ar: "تواصل وتعاون وتنمو مع متعلمين مثلك.",
    desc_en: "Connect, collaborate and grow with learners like you.",
    icon: "users",
    enabled: true,
    sort: 1,
  },
  {
    title_ar: "تعلم في أي وقت",
    title_en: "Learn Anytime",
    desc_ar: "تعلم على وتيرتك الخاصة من أي مكان.",
    desc_en: "Learn at your own pace from anywhere.",
    icon: "clock",
    enabled: true,
    sort: 2,
  },
  {
    title_ar: "تعليم عالي الجودة",
    title_en: "High Quality Education",
    desc_ar: "دورات مصممة بعناية من قبل خبراء.",
    desc_en: "Courses crafted carefully by experts.",
    icon: "graduation-cap",
    enabled: true,
    sort: 3,
  },
]

export const DEFAULT_HERO_FEATURES_JSON = JSON.stringify({ cards: DEFAULT_HERO_FEATURE_CARDS })

function hostsMatch(currentHost: string, urlHost: string): boolean {
  const current = currentHost.toLowerCase().replace(/^www\./, "")
  const target = urlHost.toLowerCase().replace(/^www\./, "")
  if (!current || !target) return false
  return current === target || current.endsWith(`.${target}`) || target.endsWith(`.${current}`)
}

export function normalizeHeroFeatureHref(raw?: string, currentHost?: string): string {
  const value = String(raw || "").trim()
  if (!value) return ""
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value)
      const host =
        currentHost ||
        (typeof window !== "undefined" ? window.location.host : "")
      if (host && hostsMatch(host, parsed.host)) {
        return `${parsed.pathname}${parsed.search}${parsed.hash}`
      }
    } catch {
      /* keep absolute URL */
    }
    return value
  }
  return value.startsWith("/") ? value : `/${value}`
}

export function isExternalHeroFeatureHref(href: string): boolean {
  return /^https?:\/\//i.test(href)
}
