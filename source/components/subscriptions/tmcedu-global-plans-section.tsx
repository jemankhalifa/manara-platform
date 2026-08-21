"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useRouter } from "next/navigation"
import { Check, Rocket, Target, Trophy, type LucideIcon } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { pickLocalizedPlanText } from "@/lib/localized-plan-text"
import {
  parseTmceduPlanDescription,
  parseTmceduPlanIdFromDescription,
  TMCEDU_GLOBAL_PLANS_SECTION,
  TMCEDU_PLAN_ORDER,
  type TmceduPlanId,
} from "@/lib/tmcedu"
import { cn } from "@/lib/utils"

type GlobalPlan = {
  id: string
  name: string
  description?: string | null
  price: number
  durationDays: number
  isActive?: boolean
}

const PLAN_UI: Record<
  TmceduPlanId,
  { headerBg: string; Icon: LucideIcon; showBestValueBadge?: boolean }
> = {
  accelerator: { headerBg: "#0d9488", Icon: Rocket },
  achiever: { headerBg: "#ea580c", Icon: Trophy },
  champion: { headerBg: "#db2777", Icon: Target, showBestValueBadge: true },
}

function isGoldenGuaranteeLine(line: string): boolean {
  const normalized = line.toLowerCase()
  return normalized.includes("ضمان ذهبي") || normalized.includes("golden guarantee")
}

export default function TmceduGlobalPlansSection({
  showViewAllButton = false,
  maxItems,
}: {
  showViewAllButton?: boolean
  maxItems?: number
}) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { formatCurrency } = usePlatformCurrency()
  const router = useRouter()
  const { showToast, isLoggedIn } = useStore()

  const { data: plansData, loading } = useApi<GlobalPlan[]>(() => api.getGlobalPlans(), {
    immediate: true,
  })

  const plans = useMemo(() => {
    if (!Array.isArray(plansData)) return []
    const rows = plansData
      .filter((p) => p?.isActive !== false)
      .map((plan) => {
        const planId = parseTmceduPlanIdFromDescription(plan.description)
        if (!planId) return null
        return {
          plan,
          planId,
          sort: TMCEDU_PLAN_ORDER.indexOf(planId),
        }
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => a.sort - b.sort)
      .map((row) => row.plan)

    if (typeof maxItems === "number" && maxItems > 0) return rows.slice(0, maxItems)
    return rows
  }, [plansData, maxItems])

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8" dir={isAr ? "rtl" : "ltr"}>
        <div className="mx-auto mb-10 h-8 max-w-md animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (plans.length === 0) return null

  const sectionTitle = isAr
    ? TMCEDU_GLOBAL_PLANS_SECTION.titleAr
    : TMCEDU_GLOBAL_PLANS_SECTION.titleEn

  const handleRegister = (planId: string) => {
    if (!isLoggedIn) {
      showToast(isAr ? "سجل دخولك أولاً للاشتراك" : "Please sign in to subscribe", "error")
      router.push(`/login?redirect=${encodeURIComponent(`/checkout?globalPlanId=${planId}`)}`)
      return
    }
    router.push(`/checkout?globalPlanId=${planId}`)
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8" dir={isAr ? "rtl" : "ltr"}>
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h2 className="text-2xl font-bold tracking-tight text-[#21aee6] sm:text-3xl">{sectionTitle}</h2>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const planId = parseTmceduPlanIdFromDescription(plan.description)!
          const ui = PLAN_UI[planId]
          const Icon = ui.Icon
          const localizedDescription = pickLocalizedPlanText(plan.description, isAr ? "ar" : "en")
          const { subtitle, features } = parseTmceduPlanDescription(localizedDescription)
          const displayName = pickLocalizedPlanText(plan.name, isAr ? "ar" : "en")
          const showPrice = Number(plan.price) > 0

          return (
            <article
              key={plan.id}
              className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]"
            >
              <div
                className="flex flex-col items-center px-5 py-6 text-center text-white"
                style={{ backgroundColor: ui.headerBg }}
              >
                <Icon className="mb-3 h-8 w-8" aria-hidden />
                <h3
                  className={cn(
                    "text-xl font-black tracking-wide",
                    !isAr && "uppercase",
                  )}
                >
                  {displayName}
                </h3>
                {subtitle ? (
                  <p className="mt-1 text-sm font-medium text-white/90">{subtitle}</p>
                ) : null}
              </div>

              {ui.showBestValueBadge ? (
                <div className={cn("px-5 pt-4", isAr ? "text-right" : "text-left")}>
                  <span className="inline-flex rounded-full bg-[#f97316] px-3 py-1 text-xs font-bold text-white">
                    {isAr ? "الأكثر توفيراً" : "Best Value"}
                  </span>
                </div>
              ) : null}

              {showPrice ? (
                <p className="px-5 pt-4 text-2xl font-extrabold text-[#0a1628]">
                  {formatCurrency(Number(plan.price))}
                </p>
              ) : null}

              {features.length > 0 ? (
                <ul className={cn("flex-1 space-y-2.5 px-5 py-5 text-sm text-[#334155]", isAr ? "text-right" : "text-left")}>
                  {features.map((line, lineIdx) => (
                    <li key={`${plan.id}-feature-${lineIdx}`} className="flex items-start gap-2.5">
                      <Check
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          isGoldenGuaranteeLine(line) ? "text-amber-500" : "text-slate-400",
                        )}
                        aria-hidden
                      />
                      <span
                        className={cn(
                          "leading-relaxed",
                          isGoldenGuaranteeLine(line) && "font-semibold text-amber-600",
                        )}
                      >
                        {line}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="px-5 pb-6 pt-2">
                <Button
                  className="h-11 w-full rounded-full bg-[#21aee6] text-base font-bold text-white hover:bg-[#1a9fd4]"
                  onClick={() => handleRegister(plan.id)}
                >
                  {isAr ? "تسجيل" : "Register"}
                </Button>
              </div>
            </article>
          )
        })}
      </div>

      {showViewAllButton ? (
        <div className="mt-8 flex justify-center">
          <Button asChild size="lg" className="rounded-full px-8">
            <Link href="/plans">{isAr ? "عرض كل الخطط" : "View All Plans"}</Link>
          </Button>
        </div>
      ) : null}
    </section>
  )
}
