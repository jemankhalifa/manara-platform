"use client"

import Link from "next/link"
import { BookOpen, Lock, Target, GraduationCap } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isTenantPageEnabled } from "@/lib/tenant-theme"

export function GoalsTargetsHomeSections() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const pageConfig = themeCtx?.config?.pageConfig

  const cards = [
    {
      href: "/courses",
      enabled: isTenantPageEnabled(pageConfig, "courses"),
      icon: GraduationCap,
      titleAr: "الدورات",
      titleEn: "Courses",
      descAr: "دروس فيديو في التحليل والتداول.",
      descEn: "Video lessons on market analysis and trading.",
    },
    {
      href: "/recommendations",
      enabled: isTenantPageEnabled(pageConfig, "recommendations"),
      icon: Target,
      titleAr: "التوصيات",
      titleEn: "Recommendations",
      descAr: "إعدادات السوق للمشتركين + دردشة مع الفريق.",
      descEn: "Market setups for members + team chat.",
    },
  ].filter((c) => c.enabled)

  return (
    <div dir={dir} className="goals-targets-site overflow-x-clip">
      <section className="border-b border-[#D8E4EC]/60 bg-white py-10 sm:py-14">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-4 py-1.5 text-xs font-bold text-[#0EA5E9]">
              <BookOpen className="h-3.5 w-3.5" />
              {isAr ? "ابدأ رحلتك" : "Start your journey"}
            </p>
            <h2 className="mt-4 text-xl font-black text-[#081827] sm:text-3xl">
              {isAr ? "منصة البورصة في مكان واحد" : "Your bourse platform in one place"}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#6F8293] sm:text-base">
              {isAr
                ? "دورات للأسواق وتوصيات حصرية للمشتركين — مع تجربة مجانية 3 أيام."
                : "Market courses and member-only recommendations — with a 3-day free trial."}
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:max-w-2xl sm:mx-auto">
            {cards.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-2xl border border-[#D8E4EC] bg-[#F5F8FA] p-5 transition hover:border-[#38BDF8]/50 hover:shadow-md"
              >
                <card.icon className="h-8 w-8 text-[#102D44] transition group-hover:text-[#0EA5E9]" />
                <h3 className="mt-4 font-bold text-[#081827]">{isAr ? card.titleAr : card.titleEn}</h3>
                <p className="mt-2 text-sm leading-6 text-[#6F8293]">{isAr ? card.descAr : card.descEn}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#081827] py-8 sm:py-10 text-white">
        <div className="container mx-auto flex flex-col items-stretch justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
            <div className="min-w-0">
              <p className="font-bold">{isAr ? "تجربة مجانية 3 أيام للتوصيات" : "3-day free trial for recommendations"}</p>
              <p className="mt-1 text-sm text-white/70">
                {isAr ? "سجّل كطالب جديد واستكشف التوصيات الكاملة." : "Register as a student and unlock full recommendation details."}
              </p>
            </div>
          </div>
          <Button asChild className="w-full shrink-0 rounded-xl bg-[#38BDF8] font-bold text-[#081827] hover:bg-cyan-300 sm:w-auto">
            <Link href="/register">{isAr ? "إنشاء حساب" : "Create account"}</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
