"use client"

import { CheckCircle2, MessageCircle, Bot } from "lucide-react"
import { useEffect, useState } from "react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import SeraChatModal from "@/components/home/sera-chat-modal"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import DrSeraLearningSection from "@/components/home/dr-sera-learning-section"
import {
  isEmbryobloomAcademyConfig,
  isEmbryobloomAcademyHostname,
} from "@/lib/is-embryobloom-academy-tenant"

export default function EmbryobloomSupportSection() {
  const [isSeraOpen, setIsSeraOpen] = useState(false)
  const [embryobloomHost, setEmbryobloomHost] = useState(() =>
    typeof window !== "undefined" ? isEmbryobloomAcademyHostname(window.location.hostname) : false
  )
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const isEmbryoBloomTenant =
    embryobloomHost || isEmbryobloomAcademyConfig(themeCtx?.config)
  const sectionConfig = themeCtx?.config?.sectionConfig as Record<string, boolean> | undefined
  const whatsapp = themeCtx?.config?.whatsapp || "01007001352"
  const sc = themeCtx?.config?.siteContent || {}
  const normalizeDigits = (value: string) => value.replace(/\D/g, "")
  const tenantWhatsappRaw = String(whatsapp || "").trim()
  const contentWhatsappRaw = String(sc.embryobloom_support_whatsapp_number || "").trim()
  const brandingWhatsappRaw = String(branding.contactPhone || "").trim()
  const contentLooksAutoSeeded =
    contentWhatsappRaw.length > 0 &&
    tenantWhatsappRaw.length > 0 &&
    normalizeDigits(contentWhatsappRaw) === normalizeDigits(tenantWhatsappRaw)

  // Auto-seeded value should not block Admin branding updates.
  const cardWhatsappNumber =
    (!contentLooksAutoSeeded && contentWhatsappRaw) ||
    brandingWhatsappRaw ||
    contentWhatsappRaw ||
    tenantWhatsappRaw
  const whatsappLink = `https://wa.me/${String(cardWhatsappNumber).replace(/\D/g, "")}`
  const showDrSeraLearningSection =
    isEmbryoBloomTenant && sectionConfig?.dr_sera_learning_experience !== false

  useEffect(() => {
    if (typeof window === "undefined") return
    setEmbryobloomHost(isEmbryobloomAcademyHostname(window.location.hostname))
  }, [])

  return (
    <section
      className="py-16 sm:py-20"
      style={{
        backgroundColor: isEmbryoBloomTenant ? "#cf9eab" : "var(--color-body-bg)",
      }}
    >
      <div className="container mx-auto space-y-8 px-4 sm:space-y-10">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div className="relative">
            <div className="absolute inset-0 rounded-[24px] bg-[#f5d5d5] md:rotate-2" />
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDTwM6rZ8QKm2Z09O_WayHj2R9HNzJyX6cXkEsbSOFITBv9oiraFfl0E88TOWIO0xk-eDAhZpbAQX6SJn3mR00h-E5049nmUx6KYxlxQjdI1EDY0YXeV0Dlol1QfEo5sm7_YcF9KbVGjV0sqhtoUdKnhOE9UPLSvef7rYDyc7zK9Gg5o9zgYxIQsQneAE3ACJIQUaQ_0LDiQfH57xqBZh6-KYRXob7KRjCsAInCmdUNSm9f22VmbvPa790FEsBBXh6Eh_2prp9hUL4"
              alt="Clinical embryology lab visual"
              className="relative aspect-[4/3] w-full rounded-[24px] object-cover shadow-xl"
              loading="lazy"
            />
          </div>

          <div className="space-y-5">
            <h2 className="text-3xl font-semibold leading-tight text-[var(--color-body-text)] md:text-4xl">
              {sc.embryobloom_support_hero_title_en || "Shaping the future of IVF professionals"}
            </h2>
            <p className="max-w-2xl text-[15px] leading-7 text-[var(--color-body-text)]/75">
              {sc.embryobloom_support_hero_subtitle_en || "At EmbryoBloom, we believe that the highest level of clinical precision must be balanced with profound empathy. Our curriculum is designed by world-renowned embryologists to bridge the gap between theoretical excellence and hands-on mastery."}
            </p>
            <div className="flex items-center gap-8 pt-2">
              <div>
                <p className="text-4xl font-bold text-[#8a7b1f]">98%</p>
                <p className="text-sm text-[var(--color-body-text)]/70">{sc.embryobloom_support_stat_1_label_en || "Success Rate"}</p>
              </div>
              <div className="h-12 w-px bg-[#d9d0d0]" />
              <div>
                <p className="text-4xl font-bold text-[#8a7b1f]">500+</p>
                <p className="text-sm text-[var(--color-body-text)]/70">{sc.embryobloom_support_stat_2_label_en || "Graduates"}</p>
              </div>
            </div>
          </div>
        </div>

        {showDrSeraLearningSection && (
          <div className="pt-1">
            <DrSeraLearningSection />
          </div>
        )}

        <div className="rounded-[24px] bg-[#f1eeee] px-4 py-10 sm:px-8 sm:py-12">
          <div className="mb-10 text-center">
            <h3 className="text-3xl font-semibold text-[var(--color-body-text)]">{sc.embryobloom_support_section_title_en || "Premium Support & Consultation"}</h3>
            <p className="mt-2 text-sm text-[var(--color-body-text)]/70">
              {sc.embryobloom_support_section_subtitle_en || "Expert guidance at every step of your clinical practice."}
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <article className="rounded-[22px] border border-[#e7dcc3] bg-white p-6 shadow-sm">
              <span className="inline-flex rounded-full bg-[#fde38a] px-3 py-1 text-[11px] font-semibold text-[#6f5b00]">
                {sc.embryobloom_support_ai_badge_en || "AI Powered"}
              </span>
              <h4 className="mt-4 text-3xl font-semibold text-[var(--color-body-text)]">{sc.embryobloom_support_ai_title_en || "Consult with DR Sera"}</h4>
              <p className="mt-3 text-sm leading-7 text-[var(--color-body-text)]/75">
                {sc.embryobloom_support_ai_desc_en || "Our proprietary AI assistant, trained on decades of IVF success data, providing real-time guidance for complex cases."}
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[var(--color-body-text)]/75">
                {["Case Analysis", "Protocol Optimization", "24/7 Availability"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#8a7b1f]" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setIsSeraOpen(true)}
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl border border-[#8a7b1f] text-sm font-semibold text-[#8a7b1f] transition-all duration-300 hover:bg-[#8a7b1f] hover:text-white hover:scale-[1.03]"
              >
                {/* <Bot className="me-2 h-4 w-4" /> */}
                <MessageCircle className="me-2 h-4 w-4" />
                {sc.embryobloom_support_ai_button_en || "CONNECT TO SERA"}
              </button>
            </article>

            <article className="rounded-[22px] border border-[#ead8d8] bg-white p-6 shadow-sm">
              <span className="inline-flex rounded-full bg-[#f5dede] px-3 py-1 text-[11px] font-semibold text-[#705959]">
                {sc.embryobloom_support_whatsapp_badge_en || "Direct Access"}
              </span>
              <h4 className="mt-4 text-3xl font-semibold text-[var(--color-body-text)]">{sc.embryobloom_support_whatsapp_title_en || "WhatsApp Support"}</h4>
              <p className="mt-3 text-sm leading-7 text-[var(--color-body-text)]/75">
                {sc.embryobloom_support_whatsapp_desc_en || "Direct line to our faculty for urgent clinical inquiries. When precision can't wait, our experts are just a message away."}
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[var(--color-body-text)]/75">
                {["Faculty Direct Line", "Group Mentorship", "Media Sharing Support"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#705959]" />
                    {item}
                  </li>
                ))}
              </ul>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#705959] text-sm font-semibold text-white transition-all duration-300 hover:opacity-90 hover:scale-[1.03]"
              >
                <MessageCircle className="me-2 h-4 w-4" />
                {sc.embryobloom_support_whatsapp_button_en || "START CHATTING"}
              </a>
            </article>
          </div>
        </div>
      </div>
      <SeraChatModal open={isSeraOpen} onOpenChange={setIsSeraOpen} />
    </section>
  )
}
