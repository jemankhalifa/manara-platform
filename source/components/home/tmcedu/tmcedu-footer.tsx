"use client"

import Link from "next/link"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { parseFooterPhones } from "@/lib/site-content-grids"
import { dedupePhones } from "@/lib/tenant-contact"
import { getSocialIcon } from "@/components/icons/social-icons"
import {
  TMCEDU_FOOTER_BRAND_LOCKUP,
  TMCEDU_FOOTER_COMPANY_LINKS,
  TMCEDU_FOOTER_TAGLINE,
  tmceduNavLabel,
} from "@/lib/tmcedu"
import {
  hasTenantFooterLogoOverride,
  parseTenantLogoSizePx,
  resolveTenantFooterLogoUrl,
} from "@/lib/tenant-branding"
import { TmceduBrandLogo } from "@/components/brand/tmcedu-brand-logo"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import { cn, resolveImageUrl } from "@/lib/utils"
import Image from "next/image"

function columnHeadingClass() {
  return "mb-4 text-base font-bold"
}

function columnLinkClass() {
  return "text-sm transition-colors hover:opacity-80"
}

function footerColumnClass(isAr: boolean) {
  return cn(
    "text-center sm:text-start",
    isAr && "sm:flex sm:flex-col sm:items-start",
  )
}

export function TmceduFooter() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { branding } = usePlatformBranding()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const showFooterEmail = themeCtx?.config?.generalSettings?.footer_email_visible !== false
  const email = showFooterEmail ? (themeCtx?.config?.contactEmail || "").trim() : ""
  const whatsapp = (themeCtx?.config?.whatsapp || "").trim()
  const phones = dedupePhones([
    (themeCtx?.config?.contactPhone || "").trim(),
    whatsapp,
    ...parseFooterPhones(sc?.footer_phones_json),
  ])

  const taglineFromContent = siteContentLocaleText(sc, locale, "footer_tagline", "footer_tagline_en")
  const taglineLines = taglineFromContent
    ? taglineFromContent.split(/\n+/).map((line) => line.trim()).filter(Boolean)
    : []
  const fallbackTagline = TMCEDU_FOOTER_TAGLINE[isAr ? "ar" : "en"]
  const taglineLine1 = taglineLines[0] || fallbackTagline.line1
  const taglineLine2 = taglineLines[1] || fallbackTagline.line2

  const socialLinks = (themeCtx?.config?.socialMedia || [])
    .filter((s) => typeof s.url === "string" && s.url.trim() && !s.url.trim().startsWith("#"))
    .filter((s) => !s.platform?.toLowerCase().includes("whatsapp"))
    .map((s) => ({
      icon: getSocialIcon(s.platform),
      href: s.url.trim(),
      label: s.platform,
    }))

  const copyright =
    siteContentLocaleText(sc, locale, "copyright_text", "copyright_text_en") ||
    (isAr ? "جميع الحقوق محفوظة" : "All rights reserved")
  const platformName =
    (sc?.site_name || themeCtx?.config?.business_name || branding.platformName || "TMC Edu").trim()

  const footerLogoOverride = hasTenantFooterLogoOverride(themeCtx?.config, locale, true)
  const footerLogoHeight = parseTenantLogoSizePx(sc?.footer_logo_size, 44)
  const footerLogoWidth = Math.round(footerLogoHeight * (1173 / 409))
  const footerLogoSrc = resolveImageUrl(
    resolveTenantFooterLogoUrl(themeCtx?.config, locale),
    TMCEDU_FOOTER_BRAND_LOCKUP,
  )

  return (
    <footer
      dir={dir}
      className="pb-24 lg:pb-0"
      style={{
        backgroundColor: TMCEDU_COLORS.footerBg,
        color: "#ffffff",
      }}
    >
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8 lg:items-start">
          {/* Brand */}
          <div className={footerColumnClass(isAr)}>
            <Link href="/" className="inline-flex flex-col items-center sm:items-start">
              {footerLogoOverride ? (
                <div
                  className="relative"
                  style={{ height: `${footerLogoHeight}px`, width: `${footerLogoWidth}px` }}
                >
                  <Image
                    src={footerLogoSrc}
                    alt={platformName}
                    fill
                    unoptimized
                    className="object-contain object-start"
                    sizes={`${footerLogoWidth}px`}
                  />
                </div>
              ) : (
                <TmceduBrandLogo
                  height={footerLogoHeight}
                  src={TMCEDU_FOOTER_BRAND_LOCKUP}
                  tone="dark"
                  className={isAr ? "!object-start" : undefined}
                />
              )}
              <p className="mt-4 text-lg font-bold leading-snug text-white/95 sm:text-start">
                {taglineLine1}
                <br />
                {taglineLine2}
              </p>
            </Link>
          </div>

          {/* Contact */}
          <div className={footerColumnClass(isAr)}>
            <h4 className={cn(columnHeadingClass(), "text-white sm:w-full sm:text-start")}>
              {isAr ? "تواصل معنا" : "Contact Us"}
            </h4>
            <div className={cn("space-y-2", isAr && "sm:flex sm:w-full sm:flex-col sm:items-start")}>
              {phones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className={cn(
                    "block w-fit max-w-full",
                    columnLinkClass(),
                    "text-white/75 hover:text-white",
                  )}
                  dir="ltr"
                >
                  {phone}
                </a>
              ))}
              {email ? (
                <a
                  href={`mailto:${email}`}
                  className={cn(
                    "block w-fit max-w-full break-all",
                    columnLinkClass(),
                    "text-white/75 hover:text-white",
                  )}
                  dir="ltr"
                >
                  {email}
                </a>
              ) : null}
            </div>
          </div>

          {/* Company */}
          <div className={footerColumnClass(isAr)}>
            <h4 className={cn(columnHeadingClass(), "text-white sm:w-full sm:text-start")}>
              {isAr ? "الشركة" : "Company"}
            </h4>
            <ul className={cn("space-y-2", isAr && "sm:w-full sm:text-start")}>
              {TMCEDU_FOOTER_COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(columnLinkClass(), "text-white/75 hover:text-white")}
                  >
                    {tmceduNavLabel(link, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social */}
          <div className={footerColumnClass(isAr)}>
            <h4 className={cn(columnHeadingClass(), "text-white sm:w-full sm:text-start")}>
              {isAr ? "روابط التواصل" : "Social Links"}
            </h4>
            {socialLinks.length > 0 ? (
              <div
                className={cn(
                  "flex flex-wrap gap-3 justify-center sm:justify-start",
                  isAr && "sm:w-full",
                )}
              >
                {socialLinks.map((social) => (
                  <a
                    key={`${social.label}-${social.href}`}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors hover:text-white"
                    style={{
                      borderColor: TMCEDU_COLORS.cyan,
                      color: TMCEDU_COLORS.cyan,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = TMCEDU_COLORS.cyan
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent"
                    }}
                  >
                    <social.icon className="h-5 w-5" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/60">
                {isAr ? "لا توجد روابط حالياً" : "No social links yet"}
              </p>
            )}
          </div>
        </div>

        <div
          className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-white/50"
        >
          <p>
            &copy; {new Date().getFullYear()} {platformName}. {copyright}.
          </p>
          <p className="mt-2 text-white/50">
            {isAr ? "بواسطة" : "Powered by"} Technology Makers Club
          </p>
        </div>
      </div>
    </footer>
  )
}
