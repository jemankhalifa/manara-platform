"use client"

import Link from "next/link"
import Image from "next/image"
import { m } from "framer-motion"
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { resolveTenantFooterLogoUrl } from "@/lib/tenant-branding"
import { resolveTenantDisplayPhones } from "@/lib/tenant-contact"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { mathapexContainer } from "@/lib/mathapex-theme"
import { cn } from "@/lib/utils"
import {
  MATHAPEX_BLOG_PATH,
  MATHAPEX_TESTS_PATH,
  mathapexNavLabel,
  MATHAPEX_RESOURCE_NAV_LINKS,
  MATHAPEX_TESTS_NAV_LINK,
} from "@/lib/mathapex"

const fade = (i: number) => ({
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.45 } },
})

export function MathapexFooter() {
  const { locale, dir, t } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const sc = themeCtx?.config?.siteContent
  const logo = resolveTenantFooterLogoUrl(themeCtx?.config) || themeCtx?.config?.logo_url || ""
  const siteName = sc?.site_name || themeCtx?.config?.business_name || "MathApex Academy"
  const phones = resolveTenantDisplayPhones(
    themeCtx?.config?.contactPhone,
    sc?.footer_phones_json,
  )
  const showFooterEmail = themeCtx?.config?.generalSettings?.footer_email_visible !== false
  const email = showFooterEmail ? (themeCtx?.config?.contactEmail || branding.contactEmail) : undefined
  const address = (themeCtx?.config?.address || branding.contactAddress || "").trim() || undefined

  const exploreLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/courses", label: t("nav.courses") },
    // { href: MATHAPEX_TESTS_PATH, label: mathapexNavLabel(MATHAPEX_TESTS_NAV_LINK, locale) },
    // { href: "/instructors", label: t("nav.instructors") },
    // { href: MATHAPEX_BLOG_PATH, label: mathapexNavLabel(MATHAPEX_RESOURCE_NAV_LINKS[2], locale) },
    // { href: "/plans", label: isAr ? "الاشتراكات" : "Plans" },
    { href: "/contact", label: t("nav.contact") },
  ]

  return (
    <footer dir={dir} className="relative overflow-hidden border-t border-neutral-200 bg-black text-white">
      <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-medex-red/20 blur-3xl" />
      <div className={cn(mathapexContainer, "relative py-14 lg:py-16")}>
        <m.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          className="grid gap-10 lg:grid-cols-12 lg:gap-8"
        >
          <m.div variants={fade(0)} className="lg:col-span-4">
            <Link href="/" className="mb-5 inline-flex items-center gap-3">
              {logo ? (
                <div className="relative h-11 w-11 overflow-hidden rounded-xl bg-white p-1">
                  <Image src={logo} alt={siteName} fill className="object-contain" unoptimized />
                </div>
              ) : null}
              <span className="font-medex text-lg font-bold">{siteName}</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
              {siteContentLocaleText(sc, locale, "footer_tagline", "footer_tagline_en") ||
                (isAr
                  ? "مسارك نحو إتقان الرياضيات والفيزياء"
                  : "Your path to math and physics mastery")}
            </p>
          </m.div>

          <m.div variants={fade(1)} className="lg:col-span-4">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-medex-red">
              {isAr ? "استكشف" : "Explore"}
            </h3>
            <ul className="grid grid-cols-2 gap-2.5">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1 text-sm text-neutral-300 transition-colors hover:text-white"
                  >
                    {link.label}
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </m.div>

          <m.div variants={fade(2)} className="lg:col-span-4">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-medex-red">
              {isAr ? "تواصل معنا" : "Contact"}
            </h3>
            <ul className="space-y-3 text-sm text-neutral-300">
              {phones[0] ? (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-medex-red" />
                  <a href={`tel:${phones[0]}`} className="hover:text-white">
                    {phones[0]}
                  </a>
                </li>
              ) : null}
              {email ? (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-medex-red" />
                  <a href={`mailto:${email}`} className="hover:text-white">
                    {email}
                  </a>
                </li>
              ) : null}
              {address ? (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-medex-red" />
                  <span>{address}</span>
                </li>
              ) : null}
            </ul>
          </m.div>
        </m.div>

        <m.div
          variants={fade(3)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-neutral-500 sm:flex-row"
        >
          <p>© {new Date().getFullYear()} {siteName}. {isAr ? "جميع الحقوق محفوظة" : "All rights reserved."}</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-white">
              {isAr ? "الخصوصية" : "Privacy"}
            </Link>
            <Link href="/terms" className="hover:text-white">
              {isAr ? "الشروط" : "Terms"}
            </Link>
          </div>
        </m.div>
      </div>
    </footer>
  )
}
