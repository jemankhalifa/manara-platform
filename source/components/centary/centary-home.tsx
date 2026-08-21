"use client"

import { useState, useEffect, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  Search,
  Building2,
  GraduationCap,
  Shield,
  Zap,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Users,
  BookOpen,
} from "lucide-react"
import { CENTARY, centaryT, type CentaryLocale } from "@/lib/centary-content"
import { CentaryNavbar } from "./centary-navbar"
import { CentaryFooter } from "./centary-footer"
import { CentaryShell } from "./centary-shell"
import { CentaryPartnersSection } from "./centary-partners-section"
import { cn } from "@/lib/utils"

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
}

export function CentaryHome() {
  const router = useRouter()
  const [locale, setLocale] = useState<CentaryLocale>("ar")
  const [query, setQuery] = useState("")
  const isRTL = locale === "ar"
  const t = (key: string) => centaryT(locale, key)
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = isRTL ? "rtl" : "ltr"
  }, [locale, isRTL])

  const handleSearch = (e?: FormEvent) => {
    e?.preventDefault()
    const q = query.trim()
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search")
  }

  const stats = [
    { value: "120+", label: t("stats.centers"), icon: Building2 },
    { value: "45K+", label: t("stats.students"), icon: Users },
    { value: "27", label: t("stats.governorates"), icon: MapPin },
    { value: "99.9%", label: t("stats.uptime"), icon: Zap },
  ]

  const features = [
    { icon: Search, title: t("features.search.title"), desc: t("features.search.desc") },
    { icon: Building2, title: t("features.centers.title"), desc: t("features.centers.desc") },
    { icon: GraduationCap, title: t("features.saas.title"), desc: t("features.saas.desc") },
    { icon: Shield, title: t("features.secure.title"), desc: t("features.secure.desc") },
  ]

  const steps = [
    { num: "01", title: t("how.step1.title"), desc: t("how.step1.desc") },
    { num: "02", title: t("how.step2.title"), desc: t("how.step2.desc") },
    { num: "03", title: t("how.step3.title"), desc: t("how.step3.desc") },
  ]

  return (
    <CentaryShell className="bg-white" dir={isRTL ? "rtl" : "ltr"}>
      <CentaryNavbar locale={locale} onLocaleChange={setLocale} />

      {/* Hero */}
      <section
        className="relative min-h-[92vh] flex items-center overflow-hidden pt-20"
        style={{
          background: `linear-gradient(145deg, ${CENTARY.colors.navy} 0%, ${CENTARY.colors.navyLight} 55%, #0a4480 100%)`,
        }}
      >
        <div className="absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_70%_30%,#FAAC0A_0%,transparent_45%)]" />
        <div className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(rgba(250,172,10,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(250,172,10,0.3)_1px,transparent_1px)] bg-[size:64px_64px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: isRTL ? 30 : -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7 }}
              className="space-y-6"
            >
              <span
                className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-bold tracking-wide"
                style={{ background: "rgba(250,172,10,0.15)", color: CENTARY.colors.gold }}
              >
                {t("hero.badge")}
              </span>

              <h1 className="text-4xl font-black leading-tight text-white sm:text-5xl lg:text-[3.25rem]">
                {t("hero.title")}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                {t("hero.subtitle")}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/search"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-all hover:scale-105 hover:shadow-xl"
                  style={{ background: CENTARY.colors.gold, color: CENTARY.colors.navy }}
                >
                  {t("hero.ctaPrimary")}
                  <Arrow className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-white/10"
                >
                  {t("hero.ctaSecondary")}
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="relative flex justify-center lg:justify-end"
            >
              <div className="relative">
                <div
                  className="absolute -inset-4 rounded-3xl blur-2xl opacity-30"
                  style={{ background: CENTARY.colors.gold }}
                />
                <Image
                  src={CENTARY.logo}
                  alt={CENTARY.name}
                  width={480}
                  height={200}
                  className="relative rounded-2xl shadow-2xl shadow-black/30"
                  priority
                />
              </div>
            </motion.div>
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Search */}
      <section id="search" className="relative -mt-8 z-10 mx-auto max-w-3xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-[#072A52]/10 bg-white p-6 shadow-2xl shadow-[#072A52]/10 sm:p-8"
        >
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className={cn("absolute top-1/2 h-5 w-5 -translate-y-1/2 text-[#072A52]/40", isRTL ? "right-4" : "left-4")} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("hero.searchPlaceholder")}
                  className={cn(
                    "h-14 w-full rounded-xl border-2 border-[#072A52]/10 bg-[#072A52]/[0.02] text-[#072A52] outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/20",
                    isRTL ? "pr-12 pl-4 text-right" : "pl-12 pr-4"
                  )}
                />
              </div>
              <button
                type="submit"
                className="h-14 rounded-xl px-8 text-sm font-bold transition-all hover:scale-[1.02] hover:shadow-lg sm:min-w-[140px]"
                style={{ background: CENTARY.colors.navy, color: "#fff" }}
              >
                {t("hero.searchBtn")}
              </button>
            </div>
            <p className="text-xs text-[#072A52]/50">{t("hero.searchHint")}</p>
            <Link
              href="/search"
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#072A52] hover:text-[#FAAC0A]"
            >
              {locale === "ar" ? "صفحة البحث الكاملة" : "Full search page"}
              <Arrow className="h-3 w-3" />
            </Link>
          </form>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              custom={i}
              className="rounded-2xl border border-[#072A52]/8 bg-gradient-to-br from-white to-[#072A52]/[0.03] p-6 text-center"
            >
              <stat.icon className="mx-auto mb-3 h-6 w-6" style={{ color: CENTARY.colors.gold }} />
              <p className="text-3xl font-black" style={{ color: CENTARY.colors.navy }}>{stat.value}</p>
              <p className="mt-1 text-sm text-[#072A52]/60">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-[#072A52]/[0.03] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-14 text-center"
          >
            <h2 className="text-3xl font-black sm:text-4xl" style={{ color: CENTARY.colors.navy }}>
              {t("features.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-[#072A52]/65">{t("features.subtitle")}</p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="group rounded-2xl border border-[#072A52]/8 bg-white p-6 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-[#072A52]/10"
              >
                <div
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-colors group-hover:scale-110"
                  style={{ background: CENTARY.colors.navy }}
                >
                  <f.icon className="h-6 w-6 text-[#FAAC0A]" />
                </div>
                <h3 className="mb-2 text-lg font-bold" style={{ color: CENTARY.colors.navy }}>{f.title}</h3>
                <p className="text-sm leading-relaxed text-[#072A52]/65">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <CentaryPartnersSection locale={locale} />

      {/* How it works */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-14 text-center"
          >
            <h2 className="text-3xl font-black sm:text-4xl" style={{ color: CENTARY.colors.navy }}>
              {t("how.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[#072A52]/65">{t("how.subtitle")}</p>
          </motion.div>

          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="relative text-center"
              >
                <div
                  className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-black"
                  style={{ background: CENTARY.colors.gold, color: CENTARY.colors.navy }}
                >
                  {step.num}
                </div>
                <h3 className="mb-2 text-xl font-bold" style={{ color: CENTARY.colors.navy }}>{step.title}</h3>
                <p className="text-sm leading-relaxed text-[#072A52]/65">{step.desc}</p>
                {i < steps.length - 1 && (
                  <div className="absolute top-8 hidden h-0.5 w-full bg-[#FAAC0A]/30 md:block" style={{ [isRTL ? "right" : "left"]: "60%" }} />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* For Centers */}
      <section
        className="py-20"
        style={{ background: `linear-gradient(135deg, ${CENTARY.colors.navy} 0%, ${CENTARY.colors.navyLight} 100%)` }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: isRTL ? 30 : -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h2 className="text-3xl font-black text-white sm:text-4xl">{t("forCenters.title")}</h2>
              <p className="text-white/75 leading-relaxed">{t("forCenters.subtitle")}</p>
              <ul className="space-y-3">
                {[t("forCenters.benefit1"), t("forCenters.benefit2"), t("forCenters.benefit3")].map((b, i) => (
                  <li key={i} className="flex items-center gap-3 text-white/90">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#FAAC0A]" />
                    <span className="font-medium">{b}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all hover:scale-105"
                style={{ background: CENTARY.colors.gold, color: CENTARY.colors.navy }}
              >
                {t("forCenters.cta")}
                <Arrow className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="grid grid-cols-2 gap-4"
            >
              {[
                { icon: Building2, label: locale === "ar" ? "إدارة السنتر" : "Center Management" },
                { icon: Users, label: locale === "ar" ? "إدارة الطلاب" : "Student Management" },
                { icon: BookOpen, label: locale === "ar" ? "المحتوى التعليمي" : "Course Content" },
                { icon: GraduationCap, label: locale === "ar" ? "الشهادات" : "Certificates" },
              ].map((item, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
                >
                  <item.icon className="h-8 w-8 text-[#FAAC0A]" />
                  <span className="text-center text-sm font-semibold text-white">{item.label}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="rounded-3xl border-2 border-[#FAAC0A]/30 bg-gradient-to-br from-[#FAAC0A]/10 to-[#072A52]/5 p-10 sm:p-14"
          >
            <h2 className="text-3xl font-black sm:text-4xl" style={{ color: CENTARY.colors.navy }}>
              {t("cta.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[#072A52]/65">{t("cta.subtitle")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white transition-all hover:scale-105"
                style={{ background: CENTARY.colors.navy }}
              >
                {t("hero.ctaPrimary")}
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border-2 px-7 py-3.5 text-sm font-bold transition-all hover:scale-105"
                style={{ borderColor: CENTARY.colors.gold, color: CENTARY.colors.navy }}
              >
                {t("cta.btn")}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <CentaryFooter locale={locale} />
    </CentaryShell>
  )
}
