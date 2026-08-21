"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useRouter } from "next/navigation"
import { Check, Sparkles } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { pickLocalizedPlanText } from "@/lib/localized-plan-text"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"
import { isTmceduTenant, stripTmceduPlanTag } from "@/lib/tmcedu"
import TmceduGlobalPlansSection from "@/components/subscriptions/tmcedu-global-plans-section"
import {
  CONSULTATION_PROGRAM_ORDER,
  parseConsultationProgramIdFromDescription,
  stripConsultationProgramTag,
  type ConsultationProgramId,
} from "@/lib/ares-consultation-programs"

type GlobalPlan = {
  id: string
  name: string
  description?: string | null
  price: number
  durationDays: number
  isActive?: boolean
}

type SubscriptionStatus = {
  hasGlobal?: boolean
  globalSubscription?: { endDate?: string }
}

export default function GlobalPlansCardsSection({
  showViewAllButton = false,
  maxItems,
  mode = "default",
  onSelectConsultationProgram,
}: {
  showViewAllButton?: boolean
  maxItems?: number
  /** Ares /free-consultation: show DB consultation programs with booking CTAs */
  mode?: "default" | "consultation"
  onSelectConsultationProgram?: (id: ConsultationProgramId) => void
}) {
  const { locale } = useI18n()
  const { formatCurrency } = usePlatformCurrency()
  const router = useRouter()
  const { showToast, isLoggedIn } = useStore()
  const themeCtx = useThemeConfigOptional()
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const goalsTargetsTenant = isGoalsTargetsTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const tmceduTenant = isTmceduTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const consultationMode = mode === "consultation"
  const shouldLoadPlans = !tmceduTenant || consultationMode

  const { data: plansData, loading } = useApi<GlobalPlan[]>(
    () => api.getGlobalPlans(),
    { immediate: shouldLoadPlans }
  )
  const { data: statusData } = useApi<SubscriptionStatus>(
    () => api.getMySubscriptionStatus(),
    { immediate: shouldLoadPlans }
  )

  if (tmceduTenant && !consultationMode) {
    return (
      <TmceduGlobalPlansSection showViewAllButton={showViewAllButton} maxItems={maxItems} />
    )
  }

  const plans = useMemo(() => {
    if (!Array.isArray(plansData)) return []
    let activePlans = plansData.filter((p) => p?.isActive !== false)

    if (consultationMode) {
      activePlans = activePlans
        .map((plan) => {
          const programId = parseConsultationProgramIdFromDescription(plan.description)
          if (!programId) return null
          return {
            plan,
            programId,
            sort: CONSULTATION_PROGRAM_ORDER.indexOf(programId),
          }
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .sort((a, b) => a.sort - b.sort)
        .map((row) => row.plan)
    }

    if (typeof maxItems === "number" && maxItems > 0) return activePlans.slice(0, maxItems)
    return activePlans
  }, [plansData, maxItems, consultationMode])

  if (loading || plans.length === 0) return null

  const hasGlobal = statusData?.hasGlobal === true

  const handleSubscribe = async (planId: string) => {
    if (goalsTargetsTenant) {
      if (!isLoggedIn) {
        showToast(locale === "ar" ? "سجل دخولك أولاً للاشتراك" : "Please sign in to subscribe", "error")
        router.push(`/login?redirect=${encodeURIComponent(`/checkout?globalPlanId=${planId}`)}`)
        return
      }
      router.push(`/checkout?globalPlanId=${planId}`)
      return
    }
    try {
      const res = await api.createCheckoutSession(
        [{ type: "GLOBAL_SUBSCRIPTION", globalPlanId: planId }],
        undefined,
        `${window.location.origin}/plans`
      )
      if (res.success && (res as any).data?.url) {
        window.location.href = (res as any).data.url
        return
      }
      const message = (res as any)?.message || ""
      if (message.includes("No token provided") || message.includes("Unauthorized")) {
        showToast(locale === "ar" ? "سجل دخولك أولاً للاشتراك" : "Please sign in to subscribe", "error")
        router.push("/login")
        return
      }
      if (message.includes("Stripe is not configured")) {
        const fallback = await api.subscribeToGlobalPlan(planId)
        if (fallback.success) {
          showToast(
            locale === "ar"
              ? "تم تفعيل اشتراك جميع الكورسات بنجاح"
              : "Global subscription activated successfully",
            "success"
          )
          window.location.href = `${window.location.origin}/plans`
          return
        }
      }
      showToast(
        message ||
          (locale === "ar" ? "تعذر إنشاء جلسة الدفع" : "Could not start checkout"),
        "error"
      )
    } catch {
      showToast(
        locale === "ar" ? "سجل دخولك أولاً للاشتراك" : "Please sign in to subscribe",
        "error"
      )
      router.push("/login")
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          {consultationMode
            ? locale === "ar"
              ? "برامج الاستشارة"
              : "Consultation Programs"
            : locale === "ar"
              ? "اشتراك شامل"
              : "All Courses Access"}
        </p>
        <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {consultationMode
            ? locale === "ar"
              ? "برامج الاستشارة أونلاين"
              : "Online Consultation Programs"
            : goalsTargetsTenant
              ? locale === "ar"
                ? "باقات اشتراك التوصيات"
                : "Recommendations subscriptions"
              : locale === "ar"
                ? "خطط اشتراك جميع الكورسات"
                : "Global Subscription Plans"}
        </h2>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          {consultationMode
            ? locale === "ar"
              ? "اختر الباقة المناسبة ثم أكمل نموذج الحجز في أسفل الصفحة."
              : "Choose the program that fits your needs, then complete the booking form below."
            : goalsTargetsTenant
              ? locale === "ar"
                ? "اشترك للوصول الكامل للتوصيات والدردشة. يتم التفعيل يدوياً بعد تأكيد الفريق."
                : "Subscribe for full recommendations and chat access. Activation is manual after team confirmation."
              : locale === "ar"
                ? "نفس الاشتراك يفتح لك كل الكورسات النشطة حسب مدة خطتك."
                : "One subscription unlocks all active courses for your plan duration."}
        </p>
      </div>

      {hasGlobal && !consultationMode && (
        <div className="mx-auto mb-6 max-w-3xl rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {locale === "ar"
            ? `أنت مشترك حالياً حتى ${new Date(
                statusData?.globalSubscription?.endDate || ""
              ).toLocaleDateString("ar-EG")}`
            : `You are subscribed until ${new Date(
                statusData?.globalSubscription?.endDate || ""
              ).toLocaleDateString("en-US")}`}
        </div>
      )}

      <div
        className={
          consultationMode
            ? "grid grid-cols-1 gap-6 lg:grid-cols-2"
            : "grid grid-cols-1 gap-5 md:grid-cols-3"
        }
      >
        {plans.map((plan, idx) => {
          const programId = parseConsultationProgramIdFromDescription(plan.description)
          const featured = consultationMode
            ? programId === "strategic"
            : idx === 1
          const localizedDescription = stripConsultationProgramTag(
            stripTmceduPlanTag(
              pickLocalizedPlanText(plan.description, locale === "ar" ? "ar" : "en")
            )
          )
          const benefitLines = localizedDescription
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
          const isComplimentary = consultationMode && Number(plan.price) <= 0
          const showPrice = Number(plan.price) > 0
          return (
            <article
              key={plan.id}
              className={[
                "relative flex h-full flex-col rounded-2xl border bg-card p-6 transition-all duration-200",
                featured
                  ? "border-primary/60 shadow-[0_20px_50px_rgba(15,23,42,0.18)] md:-translate-y-2"
                  : "border-border hover:border-primary/40",
              ].join(" ")}
            >
              {featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground">
                  {locale === "ar" ? "الأكثر طلباً" : "Most Popular"}
                </div>
              )}
              <h3 className="text-lg font-bold text-foreground">
                {pickLocalizedPlanText(plan.name, locale === "ar" ? "ar" : "en")}
              </h3>
              {(showPrice || isComplimentary) ? (
              <p
                className={`mt-3 text-3xl font-extrabold ${
                  isComplimentary ? "text-emerald-600" : "text-foreground"
                }`}
              >
                {isComplimentary
                  ? locale === "ar"
                    ? "مجاناً"
                    : "Complimentary"
                  : consultationMode
                    ? `${Number(plan.price)} USD`
                    : formatCurrency(Number(plan.price))}
              </p>
              ) : null}
              {!consultationMode ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {locale === "ar" ? `${plan.durationDays} يوم` : `${plan.durationDays} days`}
                </p>
              ) : null}
              {benefitLines.length > 0 ? (
                <ul className="mt-5 space-y-2 text-sm text-foreground">
                  {benefitLines.map((line, lineIdx) => (
                    <li key={`${plan.id}-benefit-${lineIdx}`} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 min-h-12 text-sm text-muted-foreground">
                  {locale === "ar"
                    ? "وصول كامل لجميع الدورات مع تحديثات مستمرة."
                    : "Full access to all courses with ongoing updates."}
                </p>
              )}
              <Button
                className="mt-6 w-full"
                variant={featured && !isComplimentary ? "default" : "outline"}
                disabled={!consultationMode && hasGlobal}
                onClick={() => {
                  if (consultationMode && programId && onSelectConsultationProgram) {
                    onSelectConsultationProgram(programId)
                    return
                  }
                  void handleSubscribe(plan.id)
                }}
              >
                {!consultationMode && hasGlobal
                  ? locale === "ar"
                    ? "مشترك حالياً"
                    : "Already Subscribed"
                  : consultationMode
                    ? isComplimentary
                      ? locale === "ar"
                        ? "احجز الجلسة المجانية"
                        : "Book Free Session"
                      : locale === "ar"
                        ? "احجز استشارتك الآن"
                        : "Book Your Consultation Now"
                    : locale === "ar"
                      ? "اشترك الآن"
                      : "Subscribe Now"}
              </Button>
            </article>
          )
        })}
      </div>

      {!goalsTargetsTenant && !consultationMode && (
        <div className="mx-auto mt-8 max-w-4xl px-1">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
            {locale === "ar" ? "ملاحظة" : "Note"}
          </p>
          <p className="whitespace-pre-line text-[11px] font-normal leading-relaxed text-muted-foreground sm:text-xs sm:leading-relaxed">
            {locale === "ar"
              ? "ملاحظة  اشتراك الكورس الواحد لمد 3 شهور تحصل على متابعه مستمرة للكورس وحدوث حدث واحد و كذلك جلسة استشارية واحدة  (Mentorship)"
              : "Subscribing to one course for 3 months includes continuous course follow-up, one event, and one mentorship session."}
          </p>
        </div>
      )}

      {showViewAllButton && (
        <div className="mt-8 flex justify-center">
          <Button asChild size="lg" className="px-8">
            <Link href="/plans">
              {locale === "ar" ? "عرض كل الخطط" : "View All Plans"}
            </Link>
          </Button>
        </div>
      )}
    </section>
  )
}

