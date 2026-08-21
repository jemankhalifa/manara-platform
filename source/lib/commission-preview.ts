/**
 * Client-side commission preview matching backend `adminService.previewCommission`
 * so admin UI can update instantly without round-trips.
 */

export type AppliesTo = "manual" | "platform" | "both"

export type MultiCommissionTier = {
  min_students: number
  max_students: number | null
  price_per_student: number
}

export type MultiCommissionConfig = {
  percentage_enabled: boolean
  percentage_rate: number
  percentage_applies_to: AppliesTo
  fixed_per_student_enabled: boolean
  fixed_amount_per_student: number
  fixed_applies_to: AppliesTo
  tier_based_enabled: boolean
  tier_applies_to: AppliesTo
  tiers: MultiCommissionTier[]
}

const DEFAULT_MULTI_COMMISSION_CONFIG: MultiCommissionConfig = {
  percentage_enabled: true,
  percentage_rate: 30,
  percentage_applies_to: "platform",
  fixed_per_student_enabled: false,
  fixed_amount_per_student: 0,
  fixed_applies_to: "both",
  tier_based_enabled: true,
  tier_applies_to: "manual",
  tiers: [
    { min_students: 1, max_students: 10, price_per_student: 100 },
    { min_students: 11, max_students: 20, price_per_student: 70 },
    { min_students: 21, max_students: null, price_per_student: 50 },
  ],
}

function readAppliesTo(obj: Record<string, unknown>, snake: string, camel: string): AppliesTo | undefined {
  const candidates = [obj[snake], obj[camel]]
  for (const v of candidates) {
    if (v === "manual" || v === "platform" || v === "both") return v
  }
  return undefined
}

function readBool(obj: Record<string, unknown>, snake: string, camel: string): boolean | undefined {
  const a = obj[snake]
  const b = obj[camel]
  if (typeof a === "boolean") return a
  if (typeof b === "boolean") return b
  return undefined
}

function readNum(obj: Record<string, unknown>, snake: string, camel: string): number | undefined {
  const a = obj[snake]
  const b = obj[camel]
  if (typeof a === "number" && Number.isFinite(a)) return a
  if (typeof b === "number" && Number.isFinite(b)) return b
  return undefined
}

function normalizeMultiCommissionConfig(input?: Partial<MultiCommissionConfig> | Record<string, unknown> | null): MultiCommissionConfig {
  const raw = (input ?? {}) as Record<string, unknown> & Partial<MultiCommissionConfig>
  const merged: MultiCommissionConfig = {
    ...DEFAULT_MULTI_COMMISSION_CONFIG,
    ...(raw as Partial<MultiCommissionConfig>),
    tiers: Array.isArray(raw.tiers) ? (raw.tiers as MultiCommissionTier[]) : DEFAULT_MULTI_COMMISSION_CONFIG.tiers,
  }
  const pctTarget =
    readAppliesTo(raw, "percentage_applies_to", "percentageAppliesTo") ??
    (["manual", "platform", "both"].includes(merged.percentage_applies_to) ? merged.percentage_applies_to : undefined) ??
    "platform"
  const fixedTarget =
    readAppliesTo(raw, "fixed_applies_to", "fixedAppliesTo") ??
    (["manual", "platform", "both"].includes(merged.fixed_applies_to) ? merged.fixed_applies_to : undefined) ??
    "both"
  const tierTarget =
    readAppliesTo(raw, "tier_applies_to", "tierAppliesTo") ??
    (["manual", "platform", "both"].includes(merged.tier_applies_to) ? merged.tier_applies_to : undefined) ??
    "manual"
  const pctEnabled = readBool(raw, "percentage_enabled", "percentageEnabled") ?? !!merged.percentage_enabled
  const fixedEnabled = readBool(raw, "fixed_per_student_enabled", "fixedPerStudentEnabled") ?? !!merged.fixed_per_student_enabled
  const tierEnabled = readBool(raw, "tier_based_enabled", "tierBasedEnabled") ?? !!merged.tier_based_enabled
  const pctRateFromRead = readNum(raw, "percentage_rate", "percentageRate")
  const pctRate =
    pctRateFromRead !== undefined ? pctRateFromRead : Number(merged.percentage_rate) || 0
  const fixedAmtFromRead = readNum(raw, "fixed_amount_per_student", "fixedAmountPerStudent")
  const fixedAmt =
    fixedAmtFromRead !== undefined ? fixedAmtFromRead : Number(merged.fixed_amount_per_student) || 0
  return {
    percentage_enabled: pctEnabled,
    percentage_rate: Math.max(0, Math.min(100, pctRate)),
    percentage_applies_to: pctTarget,
    fixed_per_student_enabled: fixedEnabled,
    fixed_amount_per_student: Math.max(0, fixedAmt),
    fixed_applies_to: fixedTarget,
    tier_based_enabled: tierEnabled,
    tier_applies_to: tierTarget,
    tiers: (() => {
      const arr = Array.isArray(merged.tiers) ? merged.tiers : []
      const cleaned = arr.filter((t): t is MultiCommissionTier => t != null && typeof t === "object" && "min_students" in t)
      const source = cleaned.length > 0 ? cleaned : DEFAULT_MULTI_COMMISSION_CONFIG.tiers
      return source
        .map((t, idx) => {
          const min = Math.max(1, Number(t.min_students) || idx + 1)
          const maxRaw = t.max_students == null ? null : Number(t.max_students)
          const max = maxRaw == null ? null : Math.max(min, maxRaw)
          return {
            min_students: min,
            max_students: max,
            price_per_student: Math.max(0, Number(t.price_per_student) || 0),
          }
        })
        .sort((a, b) => a.min_students - b.min_students)
    })(),
  }
}

function countByTarget(target: AppliesTo, manualCount: number, platformCount: number): number {
  if (target === "manual") return manualCount
  if (target === "platform") return platformCount
  return manualCount + platformCount
}

function computeTierTotal(
  studentCount: number,
  tiers: MultiCommissionTier[]
): { amount: number; tier: MultiCommissionTier | null } {
  const tier =
    tiers.find((t) => studentCount >= t.min_students && (t.max_students == null || studentCount <= t.max_students)) ?? null
  if (!tier || studentCount <= 0) return { amount: 0, tier: null }
  return { amount: studentCount * tier.price_per_student, tier }
}

export type CommissionPreviewResult = {
  platformFee: number
  instructorEarnings: number
  detail: string
}

export function previewMultiCommissionFromConfig(
  config: Record<string, unknown> | null | undefined,
  exampleRevenue: number,
  exampleManualStudents: number,
  examplePlatformStudents: number
): CommissionPreviewResult {
  const cfg = normalizeMultiCommissionConfig(config ?? undefined)
  const revenue = Math.max(0, Number(exampleRevenue) || 0)
  const manualStudents = Math.max(0, Number(exampleManualStudents) || 0)
  const platformStudents = Math.max(0, Number(examplePlatformStudents) || 0)

  const pctStudents = countByTarget(cfg.percentage_applies_to, manualStudents, platformStudents)
  const percentageFee =
    cfg.percentage_enabled && pctStudents > 0 ? revenue * (cfg.percentage_rate / 100) : 0

  const fixedStudents = countByTarget(cfg.fixed_applies_to, manualStudents, platformStudents)
  const fixedFee = cfg.fixed_per_student_enabled ? fixedStudents * cfg.fixed_amount_per_student : 0

  const tierStudents = cfg.tier_based_enabled
    ? countByTarget(cfg.tier_applies_to, manualStudents, platformStudents)
    : 0
  const tierResult = cfg.tier_based_enabled ? computeTierTotal(tierStudents, cfg.tiers) : { amount: 0, tier: null }

  const rawPlatformFee = percentageFee + fixedFee + tierResult.amount
  const platformFee = Math.min(rawPlatformFee, revenue)
  const instructorEarnings = Math.max(0, revenue - platformFee)

  const round2 = (n: number) => Math.round(n * 100) / 100
  const detail = [
    `percentage=${round2(percentageFee)}`,
    `fixed=${round2(fixedFee)}`,
    `tier=${round2(tierResult.amount)}`,
  ].join(", ")

  return {
    platformFee: round2(platformFee),
    instructorEarnings: round2(instructorEarnings),
    detail,
  }
}

/**
 * Parse `<input type="number">` for commission preview fields.
 * Pair with both `onChange` and `onInput` so steppers and Safari/mobile update the UI immediately (not only on blur).
 */
export function parsePreviewNumberInput(raw: string): number {
  if (raw === "" || raw === "-") return 0
  const n = Number(raw)
  return Number.isFinite(n) ? Math.max(0, n) : 0
}
