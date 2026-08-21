"use client"

import { useState, useEffect, type FormEvent } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Mail, Phone, Clock, Send, Instagram, Facebook, ArrowLeft, ArrowRight } from "lucide-react"
import { CENTARY, centaryT, type CentaryLocale } from "@/lib/centary-content"
import { CentaryNavbar } from "./centary-navbar"
import { CentaryFooter } from "./centary-footer"
import { CentaryShell } from "./centary-shell"
import { cn } from "@/lib/utils"

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .55.04.81.11v-3.5a6.37 6.37 0 0 0-.81-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.75a8.18 8.18 0 0 0 4.77 1.52V6.87a4.85 4.85 0 0 1-1.01-.18z" />
    </svg>
  )
}

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08 },
  }),
}

export function CentaryContact() {
  const [locale, setLocale] = useState<CentaryLocale>("ar")
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" })
  const isRTL = locale === "ar"
  const t = (key: string) => centaryT(locale, key)
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = isRTL ? "rtl" : "ltr"
  }, [locale, isRTL])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSending(true)
    await new Promise((r) => setTimeout(r, 800))
    setSent(true)
    setForm({ name: "", email: "", phone: "", subject: "", message: "" })
    setSending(false)
    setTimeout(() => setSent(false), 4000)
  }

  const contactInfo = [
    { icon: Phone, label: t("contact.info.phone"), value: CENTARY.phoneDisplay, href: `tel:${CENTARY.phone}` },
    { icon: Mail, label: t("contact.info.email"), value: CENTARY.email, href: `mailto:${CENTARY.email}` },
    { icon: Clock, label: t("contact.info.hours"), value: t("contact.info.hoursValue") },
  ]

  const faqs = [
    { q: t("contact.faq.q1"), a: t("contact.faq.a1") },
    { q: t("contact.faq.q2"), a: t("contact.faq.a2") },
    { q: t("contact.faq.q3"), a: t("contact.faq.a3") },
    { q: t("contact.faq.q4"), a: t("contact.faq.a4") },
  ]

  const socialLinks = [
    { href: CENTARY.social.instagram, icon: Instagram, label: "Instagram" },
    { href: CENTARY.social.tiktok, icon: TikTokIcon, label: "TikTok" },
    { href: CENTARY.social.facebook, icon: Facebook, label: "Facebook" },
  ]

  return (
    <CentaryShell className="bg-[#f8f9fb]" dir={isRTL ? "rtl" : "ltr"}>
      <CentaryNavbar locale={locale} onLocaleChange={setLocale} />

      {/* Hero */}
      <section
        className="relative pt-28 pb-16"
        style={{ background: `linear-gradient(145deg, ${CENTARY.colors.navy} 0%, ${CENTARY.colors.navyLight} 100%)` }}
      >
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_80%_20%,#FAAC0A_0%,transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-[#FAAC0A]"
            >
              <Arrow className="h-4 w-4 rotate-180" />
              {t("nav.home")}
            </Link>
            <h1 className="text-4xl font-black text-white sm:text-5xl">{t("contact.title")}</h1>
            <p className="mx-auto mt-4 max-w-2xl text-white/70">{t("contact.subtitle")}</p>
          </motion.div>
        </div>
      </section>

      {/* Form + Info */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-5">
          <motion.form
            onSubmit={handleSubmit}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-5 rounded-2xl border border-[#072A52]/8 bg-white p-6 shadow-xl shadow-[#072A52]/5 sm:p-8 lg:col-span-3"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <motion.div variants={fadeUp} custom={0}>
                <label className="mb-2 block text-sm font-semibold text-[#072A52]">{t("contact.form.name")}</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-12 w-full rounded-xl border border-[#072A52]/10 px-4 outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/15"
                />
              </motion.div>
              <motion.div variants={fadeUp} custom={1}>
                <label className="mb-2 block text-sm font-semibold text-[#072A52]">{t("contact.form.email")}</label>
                <input
                  required
                  type="email"
                  dir="ltr"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-12 w-full rounded-xl border border-[#072A52]/10 px-4 outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/15"
                />
              </motion.div>
            </div>

            <motion.div variants={fadeUp} custom={2}>
              <label className="mb-2 block text-sm font-semibold text-[#072A52]">{t("contact.form.phone")}</label>
              <input
                type="tel"
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder={CENTARY.phoneDisplay}
                className="h-12 w-full rounded-xl border border-[#072A52]/10 px-4 outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/15"
              />
            </motion.div>

            <motion.div variants={fadeUp} custom={3}>
              <label className="mb-2 block text-sm font-semibold text-[#072A52]">{t("contact.form.subject")}</label>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="h-12 w-full rounded-xl border border-[#072A52]/10 px-4 outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/15"
              />
            </motion.div>

            <motion.div variants={fadeUp} custom={4}>
              <label className="mb-2 block text-sm font-semibold text-[#072A52]">{t("contact.form.message")}</label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full resize-none rounded-xl border border-[#072A52]/10 px-4 py-3 outline-none transition-all focus:border-[#FAAC0A] focus:ring-4 focus:ring-[#FAAC0A]/15"
              />
            </motion.div>

            <motion.button
              variants={fadeUp}
              custom={5}
              type="submit"
              disabled={sending}
              className="inline-flex h-12 items-center gap-2 rounded-xl px-8 text-sm font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-60"
              style={{ background: CENTARY.colors.navy }}
            >
              {sending ? t("contact.form.sending") : (
                <>
                  <Send className="h-4 w-4" />
                  {t("contact.form.send")}
                </>
              )}
            </motion.button>

            {sent && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
              >
                {t("contact.form.success")}
              </motion.p>
            )}
          </motion.form>

          <div className="space-y-4 lg:col-span-2">
            {contactInfo.map((item, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="rounded-2xl border border-[#072A52]/8 bg-white p-5 transition-all hover:shadow-lg"
              >
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: "rgba(250,172,10,0.15)" }}
                  >
                    <item.icon className="h-5 w-5" style={{ color: CENTARY.colors.navy }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#072A52]/50">{item.label}</p>
                    {item.href ? (
                      <a href={item.href} className="mt-1 block font-bold text-[#072A52] hover:text-[#FAAC0A]" dir="ltr">
                        {item.value}
                      </a>
                    ) : (
                      <p className="mt-1 font-bold text-[#072A52]">{item.value}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              custom={3}
              className="rounded-2xl p-6 text-white"
              style={{ background: CENTARY.colors.navy }}
            >
              <p className="mb-4 text-sm font-bold text-[#FAAC0A]">{centaryT(locale, "footer.follow")}</p>
              <div className="flex gap-3">
                {socialLinks.map(({ href, icon: Icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 transition-all hover:bg-[#FAAC0A] hover:text-[#072A52]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-black sm:text-3xl" style={{ color: CENTARY.colors.navy }}>
          {t("contact.faq.title")}
        </h2>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.details
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="group rounded-xl border border-[#072A52]/8 bg-white"
            >
              <summary className={cn("cursor-pointer px-5 py-4 font-semibold text-[#072A52] list-none flex items-center justify-between")}>
                {faq.q}
                <span className="text-[#FAAC0A] transition-transform group-open:rotate-45 text-xl leading-none">+</span>
              </summary>
              <p className="border-t border-[#072A52]/5 px-5 py-4 text-sm leading-relaxed text-[#072A52]/65">{faq.a}</p>
            </motion.details>
          ))}
        </div>
      </section>

      <CentaryFooter locale={locale} />
    </CentaryShell>
  )
}
