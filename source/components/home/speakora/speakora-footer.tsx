"use client"

import Link from "next/link"
import Image from "next/image"
import { Mail, Phone, MessageCircle } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { siteContentLocaleText } from "@/lib/site-content-text"
import {
  orderSpeakoraPublishedCourses,
  parseSpeakoraHomeCourseOrder,
  SPEAKORA_COLORS,
  type SpeakoraPublishedCourse,
} from "@/lib/speakora"
import { resolveTenantFooterLogoUrl } from "@/lib/tenant-branding"
import { useApi, api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"
import { getSocialIcon } from "@/components/icons/social-icons"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { resolveWhatsAppHref } from "@/lib/whatsapp-href"

export function SpeakoraFooter() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { branding } = usePlatformBranding()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const pageConfig = themeCtx?.config?.pageConfig

  const siteName = (sc?.site_name || themeCtx?.config?.business_name || branding.platformName || "Speakora").trim()
  const logoSrc = resolveTenantFooterLogoUrl(themeCtx?.config) || (themeCtx?.config?.logo_url || branding.logo || "").trim()
  const description = siteContentLocaleText(sc, locale, "footer_description", "footer_description_en")
  const copyright = siteContentLocaleText(sc, locale, "copyright_text", "copyright_text_en") ||
    (isAr ? "© 2024 Speakora. جميع الحقوق محفوظة." : "© 2024 Speakora. All rights reserved.")

  const homepageOrder = parseSpeakoraHomeCourseOrder(sc?.speakora_home_course_order_json)

  const { data: publishedCourses } = useApi(
    async () => {
      const res = await api.getCourses({ status: "PUBLISHED", limit: 50, sort: "newest" })
      if (!res.success) return res
      return { ...res, data: normalizeApiList<Record<string, unknown>>(res.data) }
    },
    { deps: [] },
  )

  const orderedCourses = orderSpeakoraPublishedCourses(
    normalizeApiList<Record<string, unknown>>(publishedCourses).map(
      (c): SpeakoraPublishedCourse => ({
        id: String(c.id ?? ""),
        slug: String(c.slug ?? ""),
        title: String(c.title ?? ""),
        titleAr: String(c.titleAr ?? c.title ?? ""),
        titleEn: String(c.titleEn ?? c.title ?? ""),
      }),
    ),
    homepageOrder,
  )

  const coursesLinks = orderedCourses.map((c) => {
    const slug = (c.slug || "").trim()
    return {
      label: isAr
        ? String(c.titleAr ?? c.title ?? "")
        : String(c.titleEn ?? c.title ?? c.titleAr ?? ""),
      href: slug ? `/courses/${slug}` : c.id ? `/courses/${c.id}` : "/courses",
    }
  })

  const quickLinks = [
    { label: isAr ? "الرئيسية" : "Home", href: "/" },
    ...(isTenantPageEnabled(pageConfig, "courses")
      ? [{ label: isAr ? "الكورسات" : "Courses", href: "/courses" }]
      : []),
    ...(isTenantPageEnabled(pageConfig, "about")
      ? [{ label: isAr ? "عن المدرسة" : "About", href: "/about" }]
      : []),
    { label: isAr ? "آراء الطلاب" : "Testimonials", href: "/#testimonials" },
    ...(isTenantPageEnabled(pageConfig, "contact")
      ? [{ label: isAr ? "تواصل معنا" : "Contact", href: "/contact" }]
      : []),
  ]

  const phone = (themeCtx?.config?.contactPhone || "").trim()
  const email = (themeCtx?.config?.contactEmail || "").trim()
  const showFooterEmail = themeCtx?.config?.generalSettings?.footer_email_visible !== false
  const whatsapp = (themeCtx?.config?.whatsapp || "").trim()
  const whatsappHref = whatsapp ? resolveWhatsAppHref(whatsapp) : ""

  const socialLinks = (themeCtx?.config?.socialMedia || [])
    .filter((s) => typeof s.url === "string" && s.url.trim() && !s.url.trim().startsWith("#"))
    .map((s) => ({
      icon: getSocialIcon(s.platform),
      href: s.url.trim(),
      label: s.platform,
    }))

  return (
    <footer dir={dir} style={{ backgroundColor: SPEAKORA_COLORS.footer, color: "#fff" }}>
      <div className="container mx-auto grid gap-10 px-4 py-14 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            {logoSrc ? (
              <div className="relative h-10 w-10 overflow-hidden rounded-lg">
                <Image src={logoSrc} alt={siteName} fill className="object-contain" sizes="40px" />
              </div>
            ) : null}
            <span className="text-lg font-bold">{siteName}</span>
          </Link>
          {description ? <p className="mt-4 text-sm leading-relaxed text-white/75">{description}</p> : null}
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold text-white/90">{isAr ? "الكورسات" : "Courses"}</h4>
          <ul className="space-y-2">
            {coursesLinks.map((link, i) => (
              <li key={i}>
                <Link href={link.href} className="text-sm text-white/70 hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/courses" className="text-sm text-white/70 hover:text-white">
                {isAr ? "جميع الكورسات" : "All courses"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold text-white/90">{isAr ? "روابط سريعة" : "Quick links"}</h4>
          <ul className="space-y-2">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-white/70 hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold text-white/90">{isAr ? "تواصل معنا" : "Contact"}</h4>
          <ul className="space-y-3 text-sm text-white/75">
            {phone ? (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-white">
                  {phone}
                </a>
              </li>
            ) : null}
            {showFooterEmail && email ? (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-white">
                  {email}
                </a>
              </li>
            ) : null}
            {whatsappHref ? (
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0" />
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                  dir="ltr"
                >
                  {whatsapp}
                </a>
              </li>
            ) : null}
          </ul>
          {socialLinks.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {socialLinks.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-[#28A745]"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">{copyright}</div>
    </footer>
  )
}
