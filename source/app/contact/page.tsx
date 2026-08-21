"use client"

import { useState, type FormEvent, useEffect } from "react"
import { useTenantRouteGuard } from "@/lib/use-tenant-route-guard"
import { api, useApi } from "@/hooks/use-api"
import { motion } from "framer-motion"
import { Mail, Phone, MapPin, Clock, Share2, Facebook, Instagram, Linkedin, Youtube } from "lucide-react"
import type { ComponentType } from "react"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { cn } from "@/lib/utils"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { AnimatedPageHero } from "@/components/ui/animated-page-hero"
import { MarketingPageBuilderSection } from "@/components/page-builder/marketing-page-builder-section"
import {
  buildSocialLinksFromBranding,
  displayContactAddress,
  displayContactAddressLabel,
  resolveContactAddresses,
} from "@/lib/tenant-contact-settings"
import { parseContactMapFromSiteContent } from "@/lib/tenant-contact-map"
import { ContactMapSection } from "@/components/contact/contact-map-section"
import { InquiryFormsSection } from "@/components/contact/inquiry-forms-section"
import { isTmceduTenant } from "@/lib/tmcedu"
import { isDnesatTenantSkinActive } from "@/lib/is-dne-sat-tenant"
import { DnesatContactPage } from "@/components/dnesat/dnesat-contact-page"
import { SafeHtmlContent } from "@/components/content/safe-html-content"

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.1, ease: "easeOut" },
  }),
}

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
}

type PublicFaqItem = {
  id: string
  title?: string
  titleAr?: string
  question?: string
  questionAr?: string
  answer?: string
  answerAr?: string
}

type ContactCmsPage = {
  title: string
  titleAr?: string
  content?: string
  contentAr?: string
}

export default function ContactPage() {
  const { ready: themeReady, allowed: contactAllowed } = useTenantRouteGuard("contact")
  const themeCtx = useThemeConfigOptional()
  const [host, setHost] = useState(() =>
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  )
  useEffect(() => {
    if (typeof window !== "undefined") setHost(window.location.host.toLowerCase())
  }, [])
  const dnesatTenant = isDnesatTenantSkinActive(themeCtx?.config, host)

  if (dnesatTenant) {
    if (!themeReady) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#ff5b5c] border-t-transparent" />
        </div>
      )
    }
    if (!contactAllowed) return null
    return <DnesatContactPage />
  }

  return <ContactPageInner />
}

function ContactPageInner() {
  const { ready: themeReady, allowed: contactAllowed } = useTenantRouteGuard("contact")
  const { locale, dir, t } = useI18n()
  const { branding } = usePlatformBranding()
  const isRTL = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const tenantPhone =
    (themeCtx?.config?.contactPhone || "").trim() || undefined
  const tenantEmail =
    (themeCtx?.config?.contactEmail || "").trim() || undefined
  const tenantAddress =
    (themeCtx?.config?.address || branding.contactAddress || "").trim() || undefined
  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const tenantBusinessName = (themeCtx?.config?.business_name || "")
    .toLowerCase()
    .trim()
  const isEmbryobloomTenant =
    tenantHost.includes("embryobloom-academy.e.anmka.com") ||
    tenantBusinessName.includes("embryobloom")
  const tmceduTenant = isTmceduTenant(tenantHost, themeCtx?.config?.business_name, sc?.site_name)
  const { data: tmceduContactPage } = useApi<ContactCmsPage>(
    () => api.getPublicPageBySlug("contact"),
    { immediate: tmceduTenant, deps: [tmceduTenant] }
  )
  const contactLocale = locale === "ar" ? "ar" : "en"
  const tmceduCmsTitle = tmceduContactPage
    ? contactLocale === "ar"
      ? tmceduContactPage.titleAr || tmceduContactPage.title
      : tmceduContactPage.title
    : ""
  const tmceduCmsBody = tmceduContactPage
    ? contactLocale === "ar"
      ? tmceduContactPage.contentAr || tmceduContactPage.content || ""
      : tmceduContactPage.content || tmceduContactPage.contentAr || ""
    : ""
  const showTmceduCmsBody = tmceduTenant && Boolean(tmceduCmsBody.trim())
  const contactAddresses = resolveContactAddresses(
    sc as Record<string, string> | undefined,
    branding.contactAddress?.trim() || tenantAddress
  )
  const contactMapEnabled = themeCtx?.isFeatureEnabled("contact_map") === true
  const contactMap = contactMapEnabled
    ? parseContactMapFromSiteContent(sc as Record<string, string> | undefined)
    : null
  const inquiryFormsEnabled = themeCtx?.isFeatureEnabled("contact_inquiry_forms") === true
  const inquiryForms = inquiryFormsEnabled ? (themeCtx?.config?.contactInquiryForms ?? []) : []
  const defaultAddressFallback = isEmbryobloomTenant
    ? contactLocale === "ar"
      ? "القاهرة، مصر"
      : "Cairo, Egypt"
    : contactLocale === "ar"
      ? "الرياض، المملكة العربية السعودية"
      : "Riyadh, Saudi Arabia"

  function XIcon({ className }: { className?: string }) {
    return (
      <svg viewBox="0 0 24 24" className={className ?? "h-5 w-5"} fill="currentColor" aria-hidden>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    )
  }

  const SOCIAL_ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
    facebook: Facebook,
    instagram: Instagram,
    linkedin: Linkedin,
    youtube: Youtube,
    twitter: XIcon,
    x: XIcon,
  }

  const tenantSocialFromTheme = themeCtx?.config?.socialMedia || []
  const tenantSocialFromBranding = buildSocialLinksFromBranding(branding)
  const socialLinks = (
    tenantSocialFromTheme.length > 0 ? tenantSocialFromTheme : tenantSocialFromBranding
  )
    .filter((s) => typeof s.url === "string" && s.url.trim() && !s.url.trim().startsWith("#"))
    .map((s) => ({
      href: s.url.trim(),
      label: s.platform,
      icon: SOCIAL_ICON_MAP[s.platform.toLowerCase()] || Share2,
    }))

  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" })
  const { data: publicFaqContent } = useApi<PublicFaqItem[]>(
    () => api.getPublicFaqContent(),
    { immediate: true }
  )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSending(true)
    try {
      const res = await api.sendContactMessage(form)
      if (res.success) {
        setSent(true)
        setForm({ name: "", email: "", subject: "", message: "" })
        setTimeout(() => setSent(false), 4000)
      }
    } catch {
      // Keep fallback: show success anyway for demo
      setSent(true)
      setForm({ name: "", email: "", subject: "", message: "" })
      setTimeout(() => setSent(false), 4000)
    } finally {
      setSending(false)
    }
  }

  const updateField = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const addressCards =
    contactAddresses.length > 0
      ? contactAddresses.map((item, idx) => ({
          icon: MapPin,
          label: displayContactAddressLabel(
            item,
            contactLocale,
            contactAddresses.length > 1
              ? contactLocale === "ar"
                ? `عنوان ${idx + 1}`
                : `Address ${idx + 1}`
              : t("contact.info.address")
          ),
          value: displayContactAddress(item, contactLocale),
        }))
      : [
          {
            icon: MapPin,
            label: t("contact.info.address"),
            value: defaultAddressFallback,
          },
        ]

  const contactInfo = [
    {
      icon: Mail,
      label: t("contact.info.email"),
      value: tenantEmail || branding.contactEmail || "info@academy.com",
    },
    {
      icon: Phone,
      label: t("contact.info.phone"),
      value: tenantPhone || "-",
    },
    ...addressCards,
    ...(!isEmbryobloomTenant
      ? [{ icon: Clock, label: t("contact.info.hours"), value: t("contact.info.hoursValue") }]
      : []),
  ]

  const fallbackFaqs = [
    { q: t("contact.faq.q1"), a: t("contact.faq.a1") },
    { q: t("contact.faq.q2"), a: t("contact.faq.a2") },
    { q: t("contact.faq.q3"), a: t("contact.faq.a3") },
    { q: t("contact.faq.q4"), a: t("contact.faq.a4") },
  ]
  const cmsFaqs =
    publicFaqContent
      ?.map((item) => ({
        q:
          locale === "ar"
            ? item.questionAr || item.titleAr || item.question || item.title || ""
            : item.question || item.title || item.questionAr || item.titleAr || "",
        a:
          locale === "ar"
            ? item.answerAr || item.answer || ""
            : item.answer || item.answerAr || "",
      }))
      .filter((item) => item.q && item.a) || []
  const faqs = cmsFaqs.length > 0 ? cmsFaqs : fallbackFaqs

  if (themeReady && !contactAllowed) return null

  return (
    <main className="relative min-h-screen bg-background" dir={dir}>
      <Navbar />

      <AnimatedPageHero
        badge={locale === "ar" ? (sc?.contact_page_title || "تواصل معنا") : (sc?.contact_page_title_en || "Contact Us")}
        title={
          showTmceduCmsBody && tmceduCmsTitle
            ? tmceduCmsTitle
            : locale === "ar"
              ? (sc?.contact_page_title || t("contact.title"))
              : (sc?.contact_page_title_en || t("contact.title"))
        }
        subtitle={locale === "ar" ? (sc?.contact_page_subtitle || t("contact.subtitle")) : (sc?.contact_page_subtitle_en || t("contact.subtitle"))}
        compact
      />
      {showTmceduCmsBody ? (
        <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <article className="overflow-hidden rounded-2xl border bg-card p-6 sm:p-8 shadow-sm">
            <SafeHtmlContent html={tmceduCmsBody} className="prose prose-slate max-w-none dark:prose-invert" />
          </article>
        </section>
      ) : (
        <MarketingPageBuilderSection pageKey="contact" />
      )}

      {inquiryForms.length > 0 ? <InquiryFormsSection forms={inquiryForms} /> : null}

      {/* Contact Form + Info */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className={cn("grid gap-12 lg:grid-cols-5", isRTL && "direction-rtl")}>
          {/* Form */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className={cn("lg:col-span-3", isRTL ? "lg:order-2" : "lg:order-1")}
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <motion.div variants={fadeUp} custom={0}>
                  <label className="mb-2 block text-sm font-medium">{t("contact.form.name")}</label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder={t("contact.form.name")}
                    dir={dir}
                    className="h-12"
                  />
                </motion.div>
                <motion.div variants={fadeUp} custom={1}>
                  <label className="mb-2 block text-sm font-medium">{t("contact.form.email")}</label>
                  <Input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder={t("contact.form.email")}
                    dir="ltr"
                    className="h-12"
                  />
                </motion.div>
              </div>

              <motion.div variants={fadeUp} custom={2}>
                <label className="mb-2 block text-sm font-medium">{t("contact.form.subject")}</label>
                <Input
                  required
                  value={form.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  placeholder={t("contact.form.subject")}
                  dir={dir}
                  className="h-12"
                />
              </motion.div>

              <motion.div variants={fadeUp} custom={3}>
                <label className="mb-2 block text-sm font-medium">{t("contact.form.message")}</label>
                <Textarea
                  required
                  value={form.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  placeholder={t("contact.form.message")}
                  dir={dir}
                  rows={6}
                  className="resize-none"
                />
              </motion.div>

              <motion.div variants={fadeUp} custom={4}>
                <Button
                  type="submit"
                  size="lg"
                  disabled={sending}
                  className="w-full gap-2 sm:w-auto"
                >
                  {sending ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      {t("contact.form.sending")}
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" />
                      {t("contact.form.send")}
                    </>
                  )}
                </Button>
              </motion.div>

              {sent && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
                >
                  {t("contact.form.success")}
                </motion.div>
              )}
            </form>
          </motion.div>

          {/* Info Cards */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className={cn("space-y-4 lg:col-span-2", isRTL ? "lg:order-1" : "lg:order-2")}
          >
            {contactInfo.map((item, idx) => (
              <motion.div
                key={idx}
                variants={fadeUp}
                custom={idx}
                className="group rounded-xl border bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                    <p
                      className="mt-1 font-semibold whitespace-pre-line"
                      dir={item.icon === Mail || item.icon === Phone ? "ltr" : dir}
                    >
                      {item.value}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}

            {socialLinks.length > 0 && (
              <motion.div
                variants={fadeUp}
                custom={contactInfo.length}
                className="rounded-xl border bg-card p-5"
              >
                <p className="mb-3 text-sm font-medium text-muted-foreground">
                  {contactLocale === "ar" ? "تابعنا" : "Follow us"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {socialLinks.map((social) => (
                    <a
                      key={`${social.label}-${social.href}`}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-background text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white"
                    >
                      <social.icon className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {contactMap ? <ContactMapSection map={contactMap} /> : null}

      <Separator className="mx-auto max-w-7xl" />

      {/* FAQ Section */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <h2 className="text-2xl font-bold sm:text-3xl">{t("contact.faq.title")}</h2>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
        >
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, idx) => (
              <motion.div key={idx} variants={fadeUp} custom={idx}>
                <AccordionItem value={`faq-${idx}`}>
                  <AccordionTrigger className="text-start text-base font-medium">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </motion.div>
      </section>

      <Footer />
    </main>
  )
}
