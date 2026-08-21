export const GOALS_TARGETS_COLORS = {
  navy: "#081827",
  deepBlue: "#102D44",
  steel: "#6F8293",
  cyan: "#38BDF8",
  silver: "#D8E4EC",
}

/** Bourse / market platform copy — Goals Targets tenant only (see isGoalsTargetsTenant). */
export const GOALS_TARGETS_BOURSE_SITE_CONTENT: Record<string, string> = {
  site_name: "Goals Targets",
  navbar_tagline: "تعلّم البورصة. تابع التوصيات. قرّر بثقة.",
  navbar_tagline_en: "Learn the market. Follow recommendations. Trade with confidence.",
  navbar_logo_subtitle: "منصة البورصة والتوصيات",
  navbar_logo_subtitle_en: "Bourse & recommendations platform",
  hero_badge: "Goals Targets",
  hero_badge_en: "Goals Targets",
  hero_title: "منصتك العربية للبورصة والتوصيات",
  hero_title_en: "Your Arabic bourse & recommendations platform",
  hero_subtitle:
    "دورات تعليمية في الأسواق، مدونة للجميع، وتوصيات حصرية للمشتركين — مع تجربة مجانية 3 أيام للأعضاء الجدد.",
  hero_subtitle_en:
    "Market courses, public blog, and member-only trade recommendations — plus a 3-day free trial for new members.",
  hero_cta_primary: "ابدأ التجربة المجانية",
  hero_cta_primary_en: "Start free trial",
  hero_cta_secondary: "تصفح الدورات",
  hero_cta_secondary_en: "Browse courses",
  courses_title: "دورات البورصة",
  courses_title_en: "Market courses",
  courses_subtitle: "محتوى فيديو منظم يشرح التحليل والتداول خطوة بخطوة.",
  courses_subtitle_en: "Structured video lessons on analysis and trading, step by step.",
  footer_description: "منصة عربية للتعليم في البورصة، التوصيات، والدردشة مع الفريق.",
  footer_description_en: "An Arabic-first bourse education platform with recommendations and member chat.",
}

export const GOALS_TARGETS_SEO = {
  title: "Goals Targets | منصة البورصة والتوصيات",
  description:
    "منصة Goals Targets: دورات بورصة، مدونة عامة، وتوصيات للمشتركين مع تجربة مجانية 3 أيام ودردشة مع الفريق.",
  titleEn: "Goals Targets | Bourse & Recommendations",
  descriptionEn:
    "Goals Targets: market courses, public blog, member recommendations, 3-day free trial, and team chat.",
}

export function getGoalsTargetsSeo(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null,
  language?: string | null,
): { title: string; description: string } | null {
  if (!isGoalsTargetsTenant(host, businessName, siteName)) return null
  const isAr = !language || language.startsWith("ar")
  return {
    title: isAr ? GOALS_TARGETS_SEO.title : GOALS_TARGETS_SEO.titleEn,
    description: isAr ? GOALS_TARGETS_SEO.description : GOALS_TARGETS_SEO.descriptionEn,
  }
}

export type RecommendationPayload = {
  symbol: string
  market: string
  direction: string
  entry: string
  targets: string[]
  stopLoss: string
  status: string
  notes: string
  notesAr: string
  attachmentUrl: string
}

/** Register page feature bullets — Goals Targets only. */
export const GOALS_TARGETS_REGISTER_FEATURES = [
  { labelAr: "تجربة 3 أيام للتوصيات", labelEn: "3-day recommendations trial" },
  { labelAr: "دورات فيديو في البورصة", labelEn: "Bourse video courses" },
  { labelAr: "مدونة وتحديثات السوق", labelEn: "Blog & market updates" },
  { labelAr: "دردشة مع الفريق للمشتركين", labelEn: "Member team chat" },
] as const

export function isGoalsTargetsTenant(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null
): boolean {
  const blob = `${host || ""} ${businessName || ""} ${siteName || ""}`
    .toLowerCase()
    .replace(/[\s_.]/g, "-")
  return blob.includes("goals-targets") || blob.includes("goalstargets")
}

/** Clarify common admin upload failures (wrong subdomain vs generic). */
export function formatGoalsTargetsAdminUploadError(
  message: string | undefined,
  isAr: boolean,
  currentHost?: string
): string {
  const msg = String(message || "").trim()
  if (/access denied for this platform/i.test(msg)) {
    const expected = "goals-targets.e.anmka.com"
    const onWrongHost = currentHost && !currentHost.includes("goals-targets")
    if (onWrongHost) {
      return isAr
        ? `افتح لوحة التحكم من https://${expected}/admin — حساب Goals Targets لا يعمل على e.anmka.com`
        : `Open admin at https://${expected}/admin — Goals Targets accounts do not work on e.anmka.com`
    }
    return isAr
      ? "رفض الوصول لهذه المنصة. تأكد أنك على نطاق Goals Targets الصحيح."
      : "Access denied for this platform. Make sure you are on the correct Goals Targets domain."
  }
  return msg || (isAr ? "فشل رفع الصورة" : "Upload failed")
}

export function slugifyContentTitle(value: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "goals-targets-post"
}

function stringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean)
  }
  if (typeof value === "string") {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

export function serializeRecommendationPayload(payload: Partial<RecommendationPayload>): string {
  return JSON.stringify({
    symbol: payload.symbol ?? "",
    market: payload.market ?? "",
    direction: payload.direction ?? "",
    entry: payload.entry ?? "",
    targets: payload.targets ?? [],
    stopLoss: payload.stopLoss ?? "",
    status: payload.status ?? "published",
    notes: payload.notes ?? "",
    notesAr: payload.notesAr ?? "",
    attachmentUrl: payload.attachmentUrl ?? "",
  })
}

/** Parse a CSV row object (header keys) into recommendation payload fields. */
/** CSV columns for bulk recommendation import (Goals Targets admin). */
export const RECOMMENDATION_IMPORT_CSV_HEADERS = [
  "symbol",
  "market",
  "direction",
  "entry",
  "targets",
  "stopLoss",
  "notes",
  "notesAr",
  "title",
  "titleAr",
  "slug",
] as const

function csvEscapeCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function csvRow(cells: string[]): string {
  return cells.map(csvEscapeCell).join(",")
}

/** Example CSV with two sample rows — admin downloads, edits, and re-uploads. */
export const RECOMMENDATION_IMPORT_CSV_TEMPLATE = [
  RECOMMENDATION_IMPORT_CSV_HEADERS.join(","),
  csvRow([
    "XAUUSD",
    "Forex",
    "buy",
    "2320",
    "2335|2350",
    "2305",
    "Breakout above support with bullish momentum.",
    "اختراق فوق الدعم مع زخم شرائي.",
    "Gold buy setup",
    "توصية ذهب شراء",
    "gold-buy-setup",
  ]),
  csvRow([
    "COMI",
    "EGX",
    "buy",
    "85.50",
    "88|90",
    "83.20",
    "Pullback to the trend line, risk defined below support.",
    "ارتداد عند خط الاتجاه، الوقف أسفل الدعم.",
    "COMI buy",
    "شراء كومي",
    "comi-buy-setup",
  ]),
].join("\n")

/** Trigger download of the recommendations import template (UTF-8 BOM for Excel). */
export function downloadRecommendationImportTemplate(
  filename = "goals-targets-recommendations-template.csv"
): void {
  if (typeof document === "undefined") return
  const bom = "\uFEFF"
  const blob = new Blob([bom + RECOMMENDATION_IMPORT_CSV_TEMPLATE], {
    type: "text/csv;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.rel = "noopener"
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function parseRecommendationImportRow(row: Record<string, string>): RecommendationPayload {
  const targetsRaw = row.targets ?? row.target ?? ""
  const targets = targetsRaw.includes("|")
    ? targetsRaw.split("|").map((t) => t.trim()).filter(Boolean)
    : targetsRaw.split(/[,;]/).map((t) => t.trim()).filter(Boolean)

  return parseRecommendationPayload(
    serializeRecommendationPayload({
      symbol: row.symbol ?? row.Symbol ?? "",
      market: row.market ?? row.Market ?? "",
      direction: row.direction ?? row.Direction ?? "",
      entry: row.entry ?? row.Entry ?? "",
      targets,
      stopLoss: row.stopLoss ?? row.stop_loss ?? row.stoploss ?? "",
      status: row.status ?? "published",
      notes: row.notes ?? row.notes_en ?? "",
      notesAr: row.notesAr ?? row.notes_ar ?? "",
      attachmentUrl: row.attachmentUrl ?? row.attachment_url ?? "",
    })
  )
}

export function parseRecommendationPayload(raw?: string | null): RecommendationPayload {
  const fallback: RecommendationPayload = {
    symbol: "",
    market: "",
    direction: "",
    entry: "",
    targets: [],
    stopLoss: "",
    status: "published",
    notes: "",
    notesAr: "",
    attachmentUrl: "",
  }

  const body = String(raw || "").trim()
  if (!body) return fallback

  try {
    const parsed = JSON.parse(body) as Record<string, unknown>
    return {
      symbol: String(parsed.symbol || "").trim(),
      market: String(parsed.market || "").trim(),
      direction: String(parsed.direction || "").trim(),
      entry: String(parsed.entry || "").trim(),
      targets: stringList(parsed.targets),
      stopLoss: String(parsed.stopLoss || parsed.stop_loss || "").trim(),
      status: String(parsed.status || "published").trim() || "published",
      notes: String(parsed.notes || "").trim(),
      notesAr: String(parsed.notesAr || parsed.notes_ar || "").trim(),
      attachmentUrl: String(parsed.attachmentUrl || parsed.attachment_url || "").trim(),
    }
  } catch {
    return { ...fallback, notes: body }
  }
}
