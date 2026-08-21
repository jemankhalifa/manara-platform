/**
 * Parsed homepage grids from tenant siteContent (AI-generated JSON strings).
 */

export type BilingualCategoryGroup = {
  id: string
  title_ar: string
  title_en: string
  origin_ar: string
  origin_en: string
  items_ar: string[]
  items_en: string[]
  href: string
}

export type BilingualPartner = {
  name_ar: string
  name_en: string
  subtitle_ar: string
  subtitle_en: string
  initials: string
  color?: string
}

export type ServiceStep = {
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
  icon?: string
  sort?: number
}

export type HeroFeatureCard = {
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
  icon?: string
  href?: string
  enabled?: boolean
  sort?: number
}

export type PersonalPartner = {
  name_ar: string
  name_en: string
  subtitle_ar: string
  subtitle_en: string
  photo_url: string
  sort?: number
}

export type CorporatePartner = {
  name_ar: string
  name_en: string
  logo_url: string
  website_url?: string
  sort?: number
}

const GRADIENTS = [
  "from-red-500 to-rose-600",
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
] as const

export function parseCategoriesGrid(raw: string | undefined): BilingualCategoryGroup[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { groups?: unknown[] }
    const groups = Array.isArray(data.groups) ? data.groups : []
    return groups.map((g, i) => {
      const o = g as Record<string, unknown>
      const itemsAr = Array.isArray(o.items_ar) ? o.items_ar : Array.isArray(o.items) ? o.items : []
      const itemsEn = Array.isArray(o.items_en) ? o.items_en : []
      return {
        id: String(o.id || `g${i}`),
        title_ar: String(o.title_ar ?? o.title ?? ""),
        title_en: String(o.title_en ?? ""),
        origin_ar: String(o.origin_ar ?? o.origin ?? ""),
        origin_en: String(o.origin_en ?? ""),
        items_ar: itemsAr.map((x) => String(x)).filter(Boolean),
        items_en: itemsEn.map((x) => String(x)).filter(Boolean),
        href: String(o.href || "/courses"),
      }
    })
  } catch {
    return []
  }
}

export function parsePartnersGrid(raw: string | undefined): BilingualPartner[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { partners?: unknown[] }
    const list = Array.isArray(data.partners) ? data.partners : []
    return list.map((p) => {
      const o = p as Record<string, unknown>
      return {
        name_ar: String(o.name_ar ?? o.name ?? ""),
        name_en: String(o.name_en ?? ""),
        subtitle_ar: String(o.subtitle_ar ?? o.subtitle ?? ""),
        subtitle_en: String(o.subtitle_en ?? ""),
        initials: String(o.initials || "•").slice(0, 3),
        color: o.color != null ? String(o.color) : undefined,
      }
    })
  } catch {
    return []
  }
}

export function categoryGradientClass(index: number): string {
  return GRADIENTS[index % GRADIENTS.length]
}

export function partnerResolvedColor(color: string | undefined, index: number): string {
  if (color?.startsWith("var(") || (color?.startsWith("#") && color.length >= 4)) return color
  return index % 2 === 0 ? "var(--color-primary)" : "var(--color-secondary)"
}

export function parseHeroFeatureCards(raw: string | undefined): HeroFeatureCard[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { cards?: unknown[] }
    const list = Array.isArray(data.cards) ? data.cards : []
    return list
      .map((c, i) => {
        const o = c as Record<string, unknown>
        const enabledRaw = o.enabled
        return {
          title_ar: String(o.title_ar ?? o.title ?? ""),
          title_en: String(o.title_en ?? ""),
          desc_ar: String(o.desc_ar ?? o.description_ar ?? o.description ?? ""),
          desc_en: String(o.desc_en ?? o.description_en ?? ""),
          icon: o.icon != null ? String(o.icon) : undefined,
          href: o.href != null ? String(o.href) : o.link != null ? String(o.link) : undefined,
          enabled: enabledRaw === false || enabledRaw === "false" ? false : true,
          sort: typeof o.sort === "number" ? o.sort : i,
        }
      })
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  } catch {
    return []
  }
}

export function parseServicesSteps(raw: string | undefined): ServiceStep[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { steps?: unknown[] }
    const list = Array.isArray(data.steps) ? data.steps : []
    return list
      .map((s, i) => {
        const o = s as Record<string, unknown>
        return {
          title_ar: String(o.title_ar ?? o.title ?? ""),
          title_en: String(o.title_en ?? ""),
          desc_ar: String(o.desc_ar ?? o.description_ar ?? o.description ?? ""),
          desc_en: String(o.desc_en ?? o.description_en ?? ""),
          icon: o.icon != null ? String(o.icon) : undefined,
          sort: typeof o.sort === "number" ? o.sort : i,
        }
      })
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  } catch {
    return []
  }
}

export function parsePersonalPartnersGrid(raw: string | undefined): PersonalPartner[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { partners?: unknown[] }
    const list = Array.isArray(data.partners) ? data.partners : []
    return list
      .map((p, i) => {
        const o = p as Record<string, unknown>
        return {
          name_ar: String(o.name_ar ?? o.name ?? ""),
          name_en: String(o.name_en ?? ""),
          subtitle_ar: String(o.subtitle_ar ?? o.subtitle ?? ""),
          subtitle_en: String(o.subtitle_en ?? ""),
          photo_url: String(o.photo_url ?? o.imageUrl ?? o.image_url ?? ""),
          sort: typeof o.sort === "number" ? o.sort : i,
        }
      })
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  } catch {
    return []
  }
}

export type StudentProjectShowcase = {
  title_ar: string
  title_en: string
  desc_ar: string
  desc_en: string
  image_url?: string
  sort?: number
}

export function parseFooterPhones(raw: string | undefined): string[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { phones?: unknown[] }
    const list = Array.isArray(data.phones) ? data.phones : []
    return list.map((p) => String(p).trim()).filter(Boolean)
  } catch {
    return raw
      .split(/[\n,;|]+/)
      .map((p) => p.trim())
      .filter(Boolean)
  }
}

export function parseStudentProjectsGrid(raw: string | undefined): StudentProjectShowcase[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { projects?: unknown[] }
    const list = Array.isArray(data.projects) ? data.projects : []
    return list
      .map((p, i) => {
        const o = p as Record<string, unknown>
        return {
          title_ar: String(o.title_ar ?? o.title ?? ""),
          title_en: String(o.title_en ?? ""),
          desc_ar: String(o.desc_ar ?? o.description_ar ?? o.description ?? ""),
          desc_en: String(o.desc_en ?? o.description_en ?? ""),
          image_url: o.image_url != null ? String(o.image_url) : undefined,
          sort: typeof o.sort === "number" ? o.sort : i,
        }
      })
      .filter((p) => p.title_ar || p.title_en || p.desc_ar || p.desc_en)
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  } catch {
    return []
  }
}

export function parseCorporatePartnersGrid(raw: string | undefined): CorporatePartner[] {
  if (!raw?.trim()) return []
  try {
    const data = JSON.parse(raw) as { partners?: unknown[] }
    const list = Array.isArray(data.partners) ? data.partners : []
    return list
      .map((p, i) => {
        const o = p as Record<string, unknown>
        return {
          name_ar: String(o.name_ar ?? o.name ?? ""),
          name_en: String(o.name_en ?? ""),
          logo_url: String(o.logo_url ?? o.logoUrl ?? o.logo ?? ""),
          website_url: o.website_url != null ? String(o.website_url) : o.url != null ? String(o.url) : undefined,
          sort: typeof o.sort === "number" ? o.sort : i,
        }
      })
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  } catch {
    return []
  }
}
