"use client"

import { Percent, Layers, UserCircle } from "lucide-react"

type AppliesTo = "manual" | "platform" | "both"

export type EffectiveCommissionConfig = {
  percentage_enabled: boolean
  percentage_rate: number
  percentage_applies_to: AppliesTo
  fixed_per_student_enabled: boolean
  fixed_amount_per_student: number
  fixed_applies_to: AppliesTo
  tier_based_enabled: boolean
  tier_applies_to: AppliesTo
  tiers: { min_students: number; max_students: number | null; price_per_student: number }[]
}

export type CommissionSettingsPayload = {
  revenueSharePercent: number
  effective: EffectiveCommissionConfig
  usesCustomCommissionOverride: boolean
}

function appliesToLabel(isAr: boolean, t: AppliesTo) {
  if (isAr) {
    if (t === "manual") return "التسجيل اليدوي"
    if (t === "platform") return "مشتريات المنصة"
    return "الكل"
  }
  if (t === "manual") return "Manual enrollments"
  if (t === "platform") return "Platform purchases"
  return "Both"
}

type Variant = "teacher" | "instructor"

const variantStyles: Record<
  Variant,
  { ring: string; iconBg: string; iconText: string; accent: string; gradient: string; border: string }
> = {
  teacher: {
    ring: "ring-[#059669]/20",
    iconBg: "bg-[#059669]/10",
    iconText: "text-[#059669]",
    accent: "text-[#059669]",
    gradient: "from-[#059669]/5 to-[#047857]/5",
    border: "border-[#059669]/10",
  },
  instructor: {
    ring: "ring-[#8B5CF6]/20",
    iconBg: "bg-[#8B5CF6]/10",
    iconText: "text-[#8B5CF6]",
    accent: "text-[#8B5CF6]",
    gradient: "from-[#8B5CF6]/5 to-[#7C3AED]/5",
    border: "border-[#8B5CF6]/10",
  },
}

export function CommissionSettingsReadOnly({
  loading,
  data,
  locale,
  variant,
  revenueShareFallback,
  viewOnly = false,
}: {
  loading: boolean
  data: CommissionSettingsPayload | null
  locale: string
  variant: Variant
  revenueShareFallback: number
  /** When true (e.g. teacher dashboard), show that values come from admin / Commission page — no editing here. */
  viewOnly?: boolean
}) {
  const isAr = locale === "ar"
  const vs = variantStyles[variant]
  const revenueShare = data?.revenueSharePercent ?? revenueShareFallback
  const effective = data?.effective

  return (
    <div className={`mb-6 rounded-xl bg-gradient-to-br ${vs.gradient} border ${vs.border} p-4`}>
      {viewOnly ? (
        <div className="mb-4 space-y-1.5 border-b border-[#E2E8F0]/80 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
              {isAr ? "للعرض فقط" : "View only"}
            </span>
            <h4 className="text-sm font-bold text-[#0F172A]">
              {isAr ? "إعدادات العمولة" : "Commission settings"}
            </h4>
          </div>
          <p className="text-xs leading-relaxed text-[#64748B]">
            {isAr
              ? "تطابق هذه البيانات ما تضعه الإدارة في «حساب العمولات» أو في صفحة المدرّس في لوحة التحكم. لا يمكن تعديلها من هنا."
              : "This matches what administrators configure under Admin → Commission (platform defaults) or on your account in the admin user screen. You cannot change it here."}
          </p>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${vs.iconBg}`}>
          <Percent className={`w-5 h-5 ${vs.iconText}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#0F172A]">
            {isAr ? "حصة الإيرادات" : "Revenue share"}
          </p>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? `حصتك من إيرادات الدورات: ${revenueShare}% • نصيب المنصة تقريباً: ${100 - revenueShare}%`
              : `Your share of course revenue: ${revenueShare}% • Platform share (approx.): ${100 - revenueShare}%`}
          </p>
        </div>
        <span className={`text-xl font-extrabold shrink-0 ${vs.accent}`}>{revenueShare}%</span>
      </div>

      {loading && (
        <p className="text-[11px] text-[#94A3B8] mt-3">
          {isAr ? "جاري تحميل إعدادات العمولة…" : "Loading commission rules…"}
        </p>
      )}

      {!loading && effective && (
        <div className="mt-4 space-y-3 pt-4 border-t border-[#E2E8F0]/80">
          {!viewOnly ? (
            <p className="text-xs font-semibold text-[#0F172A]">
              {isAr ? "قواعد عمولة المنصة (كما في لوحة الإدارة)" : "Platform commission rules (same as Admin → Commission)"}
            </p>
          ) : null}
          {data?.usesCustomCommissionOverride ? (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1.5">
              {isAr
                ? "تنطبق عليك قواعد عمولة مخصّصة ضبطها المسؤول لحسابك (وليس الإعداد العام فقط)."
                : "Your account uses custom commission rules set by an administrator (not only the global Commission page defaults)."}
            </p>
          ) : (
            <p className="text-[11px] text-[#64748B]">
              {isAr
                ? "تستخدم حسابك الإعدادات العامة من صفحة «حساب العمولات» في لوحة الإدارة."
                : "Your account follows the global rules from Admin → Commission."}
            </p>
          )}

          <ul className="space-y-2 text-xs text-[#334155]">
            {effective.percentage_enabled && (
              <li className="flex gap-2 items-start">
                <Percent className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#64748B]" />
                <span>
                  {isAr ? "نسبة مئوية من الإيرادات: " : "Percentage of revenue: "}
                  <strong>{effective.percentage_rate}%</strong>
                  {" · "}
                  {appliesToLabel(isAr, effective.percentage_applies_to)}
                </span>
              </li>
            )}
            {effective.fixed_per_student_enabled && (
              <li className="flex gap-2 items-start">
                <UserCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#64748B]" />
                <span>
                  {isAr ? "مبلغ ثابت لكل طالب: " : "Fixed per student: "}
                  <strong>{effective.fixed_amount_per_student}</strong>
                  {" · "}
                  {appliesToLabel(isAr, effective.fixed_applies_to)}
                </span>
              </li>
            )}
            {effective.tier_based_enabled && effective.tiers?.length > 0 && (
              <li className="space-y-1.5">
                <div className="flex gap-2 items-center">
                  <Layers className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>
                    {isAr ? "شرائح الطلاب" : "Student tiers"} — {appliesToLabel(isAr, effective.tier_applies_to)}
                  </span>
                </div>
                <ul className="ms-5 space-y-1 text-[11px] text-[#64748B]">
                  {effective.tiers.map((tier, i) => (
                    <li key={i}>
                      {tier.min_students}
                      {tier.max_students != null ? `–${tier.max_students}` : "+"}{" "}
                      {isAr ? "طلاب: " : "students: "}
                      <strong className="text-[#334155]">{tier.price_per_student}</strong>
                      {isAr ? " لكل طالب" : " / student"}
                    </li>
                  ))}
                </ul>
              </li>
            )}
            {!effective.percentage_enabled && !effective.fixed_per_student_enabled && !effective.tier_based_enabled && (
              <li className="text-[#64748B]">{isAr ? "لا توجد قواعد عمولة مفعّلة حالياً." : "No commission rules are enabled."}</li>
            )}
          </ul>
        </div>
      )}

      <p className="text-[11px] text-[#94A3B8] mt-3">
        {viewOnly
          ? isAr
            ? "لطلب تعديل: تواصل مع الإدارة أو الدعم."
            : "To request changes, contact your platform administrator or support."
          : isAr
            ? "للاستفسار أو تعديل النسبة تواصل مع الدعم."
            : "Contact support if you need changes to your rates."}
      </p>
    </div>
  )
}
