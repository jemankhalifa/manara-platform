"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Lock, MessageCircle, ShieldCheck, Target, TrendingUp } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { parseRecommendationPayload } from "@/lib/goals-targets"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { GoalsTargetsAiChatWidget } from "@/components/goals-targets/goals-targets-ai-chat-widget"

type GlobalPlan = { id: string; name: string; price: number; durationDays: number; isActive?: boolean }

type RecommendationItem = {
  id: string
  title: string
  titleAr?: string
  content?: string | null
  contentAr?: string | null
  category?: string
  author?: string
  createdAt?: string
  locked?: boolean
}

type RecommendationsResponse = {
  data: RecommendationItem[]
  hasAccess: boolean
  accessType: "guest" | "trial" | "subscription" | "expired_trial" | "admin"
  trialEndsAt?: string | null
  trialNotStarted?: boolean
  trialPolicy?: string
}

export default function RecommendationsPage() {
  const { locale, dir } = useI18n()
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const isAr = locale === "ar"
  const themeReady = themeCtx?.ready ?? true
  const recommendationsAllowed =
    isTenantPageEnabled(themeCtx?.config?.pageConfig, "recommendations") &&
    (themeCtx?.isFeatureEnabled("recommendations") ?? true)
  const plansAllowed = isTenantPageEnabled(themeCtx?.config?.pageConfig, "plans") && (themeCtx?.isFeatureEnabled("subscriptions") ?? false)
  const messagesAllowed = themeCtx?.isFeatureEnabled("messages") ?? true
  const { data: plansData } = useApi<GlobalPlan[]>(() => api.getGlobalPlans(), { immediate: plansAllowed })
  const bundlePlan = useMemo(() => {
    const list = Array.isArray(plansData) ? plansData : []
    return list.find((p) => p.isActive !== false) ?? list[0] ?? null
  }, [plansData])
  const checkoutHref = bundlePlan ? `/checkout?globalPlanId=${bundlePlan.id}` : "/checkout"
  const { data, loading, refetch } = useApi<RecommendationsResponse>(() => api.getPublicRecommendations({ limit: 50 }))
  const [startingTrial, setStartingTrial] = useState(false)
  const items = Array.isArray(data?.data) ? data.data : []
  const hasAccess = Boolean(data?.hasAccess)

  useEffect(() => {
    if (themeReady && !recommendationsAllowed) router.replace("/")
  }, [themeReady, recommendationsAllowed, router])

  if (themeReady && !recommendationsAllowed) return null

  return (
    <div dir={dir} className="goals-targets-site min-h-screen overflow-x-clip bg-[#F5F8FA] text-[#081827]">
      <Navbar />
      <main>
        <section className="relative overflow-hidden bg-[#081827] py-16 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.25),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(216,228,236,0.15),transparent_30%)]" />
          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-white/5 px-4 py-2 text-sm font-bold text-cyan-100">
              <Target className="h-4 w-4" />
              {isAr ? "توصيات الأعضاء" : "Member Recommendations"}
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">
              {isAr ? "توصيات البورصة للمشتركين" : "Bourse recommendations for members"}
            </h1>
            <p className="mt-4 max-w-2xl text-white/70">
              {isAr
                ? "معاينة للزوار، وتفاصيل كاملة (رمز، سوق، دخول، أهداف، وقف) للمشتركين أو خلال التجربة المجانية 3 أيام — مع دردشة مباشرة مع الفريق."
                : "Visitors see previews; members and 3-day trial users get full setup details (symbol, market, entry, targets, stop) plus live chat with the team."}
            </p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
          {!hasAccess && (
            <div className="mb-8 rounded-3xl border border-cyan-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-black">
                    <Lock className="h-5 w-5 text-[#0EA5E9]" />
                    {isAr ? "التفاصيل الكاملة للأعضاء فقط" : "Full details are members-only"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {data?.trialNotStarted
                      ? (isAr ? "اضغط لبدء تجربتك المجانية 3 أيام للتوصيات." : "Tap below to start your 3-day recommendations trial.")
                      : data?.accessType === "expired_trial"
                      ? (isAr ? "انتهت التجربة المجانية. ادفع 100 جنيه لفتح التوصيات لمدة 30 يوماً." : "Your free trial has ended. Pay 100 EGP for 30 days of full recommendations access.")
                      : (isAr ? "سجّل دخولك لبدء تجربة مجانية 3 أيام." : "Log in to start your 3-day free trial.")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data?.trialNotStarted && (
                    <Button
                      className="rounded-xl bg-[#0EA5E9] text-white hover:bg-cyan-600"
                      disabled={startingTrial}
                      onClick={async () => {
                        setStartingTrial(true)
                        try {
                          const r = await api.startRecommendationTrial()
                          if (r.success) await refetch()
                        } finally {
                          setStartingTrial(false)
                        }
                      }}
                    >
                      {isAr ? "ابدأ التجربة المجانية" : "Start free trial"}
                    </Button>
                  )}
                  <Button asChild className="rounded-xl bg-[#102D44] text-white hover:bg-[#081827]">
                    <Link href="/login">{isAr ? "تسجيل الدخول" : "Login"}</Link>
                  </Button>
                  {plansAllowed && data?.accessType === "expired_trial" && (
                    <Button asChild className="rounded-xl bg-[#0EA5E9] text-white hover:bg-cyan-600">
                      <Link href={checkoutHref}>
                        {isAr ? "ادفع 100 جنيه — 30 يوم" : "Pay 100 EGP — 30 days"}
                      </Link>
                    </Button>
                  )}
                  {plansAllowed && data?.accessType !== "expired_trial" && (
                    <Button asChild variant="outline" className="rounded-xl border-[#102D44]/20">
                      <Link href={checkoutHref}>{isAr ? "فتح التوصيات" : "Unlock recommendations"}</Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {hasAccess && (
            <div className="mb-8 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="flex items-center gap-2 font-bold">
                  <ShieldCheck className="h-5 w-5" />
                  {data?.accessType === "trial"
                    ? (isAr ? "أنت داخل فترة التجربة المجانية." : "You are in the free trial period.")
                    : (isAr ? "لديك وصول كامل للتوصيات." : "You have full recommendations access.")}
                </p>
                {messagesAllowed && (
                  <Button asChild className="rounded-xl bg-emerald-700 text-white hover:bg-emerald-800">
                    <Link href="/dashboard/messages">
                      <MessageCircle className="me-2 h-4 w-4" />
                      {isAr ? "اسأل في الشات" : "Ask in chat"}
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">
              {isAr ? "جاري تحميل التوصيات..." : "Loading recommendations..."}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
              <h2 className="text-xl font-bold">{isAr ? "لا توجد توصيات منشورة بعد" : "No published recommendations yet"}</h2>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {items.map((item) => {
                const payload = parseRecommendationPayload(isAr ? item.contentAr || item.content : item.content || item.contentAr)
                const title = isAr ? item.titleAr || item.title : item.title
                return (
                  <article key={item.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0EA5E9]">{payload.market || item.category || "Market"}</p>
                        <h2 className="mt-2 text-2xl font-black">{payload.symbol || title}</h2>
                        <p className="mt-1 text-sm text-slate-500">{title}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                        {payload.direction || item.author || (isAr ? "توصية" : "Recommendation")}
                      </span>
                    </div>

                    {item.locked ? (
                      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                        <Lock className="mx-auto h-7 w-7 text-slate-400" />
                        <p className="mt-2 font-bold">{isAr ? "تفاصيل الدخول والأهداف مخفية" : "Entry and target details are locked"}</p>
                        <p className="mt-1 text-sm text-slate-500">{isAr ? "ابدأ التجربة أو اشترك لعرض التفاصيل." : "Start trial or subscribe to view details."}</p>
                      </div>
                    ) : (
                      <div className="mt-6 grid gap-3 sm:grid-cols-2">
                        <Info label={isAr ? "الدخول" : "Entry"} value={payload.entry || "-"} />
                        <Info label={isAr ? "وقف الخسارة" : "Stop Loss"} value={payload.stopLoss || "-"} />
                        <div className="sm:col-span-2 rounded-2xl bg-[#F5F8FA] p-4">
                          <p className="text-xs font-bold text-slate-500">{isAr ? "الأهداف" : "Targets"}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(payload.targets.length ? payload.targets : ["-"]).map((target) => (
                              <span key={target} className="rounded-full bg-white px-3 py-1 text-sm font-bold text-[#102D44] ring-1 ring-slate-200">
                                <TrendingUp className="me-1 inline h-3.5 w-3.5 text-[#0EA5E9]" />
                                {target}
                              </span>
                            ))}
                          </div>
                        </div>
                        {(isAr ? payload.notesAr || payload.notes : payload.notes || payload.notesAr) && (
                          <p className="sm:col-span-2 whitespace-pre-line rounded-2xl bg-[#081827] p-4 text-sm leading-7 text-white/80">
                            {isAr ? payload.notesAr || payload.notes : payload.notes || payload.notesAr}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>
      <GoalsTargetsAiChatWidget />
      <Footer />
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F5F8FA] p-4">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-black text-[#102D44]">{value}</p>
    </div>
  )
}
