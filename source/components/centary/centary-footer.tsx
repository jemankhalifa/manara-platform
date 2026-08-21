"use client"

import Link from "next/link"
import Image from "next/image"
import { Instagram, Facebook, Phone, Mail } from "lucide-react"
import { CENTARY, centaryT, type CentaryLocale } from "@/lib/centary-content"

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .55.04.81.11v-3.5a6.37 6.37 0 0 0-.81-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.75a8.18 8.18 0 0 0 4.77 1.52V6.87a4.85 4.85 0 0 1-1.01-.18z" />
    </svg>
  )
}

interface CentaryFooterProps {
  locale: CentaryLocale
}

export function CentaryFooter({ locale }: CentaryFooterProps) {
  const isRTL = locale === "ar"
  const t = (key: string) => centaryT(locale, key)
  const year = new Date().getFullYear()

  const socialLinks = [
    { href: CENTARY.social.instagram, icon: Instagram, label: "Instagram" },
    { href: CENTARY.social.tiktok, icon: TikTokIcon, label: "TikTok" },
    { href: CENTARY.social.facebook, icon: Facebook, label: "Facebook" },
  ]

  return (
    <footer
      className="relative overflow-hidden"
      style={{ background: CENTARY.colors.navy }}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_30%_20%,#FAAC0A_0%,transparent_50%)]" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2 space-y-4">
            <Image
              src={CENTARY.logo}
              alt={CENTARY.name}
              width={160}
              height={56}
              className="h-14 w-auto object-contain brightness-110"
            />
            <p className="max-w-md text-sm leading-relaxed text-white/70">
              {t("footer.desc")}
            </p>
            <p className="text-xs font-medium text-[#FAAC0A]">{CENTARY.tagline[locale]}</p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[#FAAC0A]">
              {t("footer.links")}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/" className="text-sm text-white/75 transition-colors hover:text-white">
                  {t("nav.home")}
                </Link>
              </li>
              <li>
                <Link href="/search" className="text-sm text-white/75 transition-colors hover:text-white">
                  {t("nav.search")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-sm text-white/75 transition-colors hover:text-white">
                  {t("nav.contact")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[#FAAC0A]">
              {t("footer.contact")}
            </h3>
            <ul className="space-y-3">
              <li>
                <a
                  href={`tel:${CENTARY.phone}`}
                  className="flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-white"
                  dir="ltr"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#FAAC0A]" />
                  {CENTARY.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CENTARY.email}`}
                  className="flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-white"
                  dir="ltr"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#FAAC0A]" />
                  {CENTARY.email}
                </a>
              </li>
            </ul>

            <h3 className="mb-3 mt-6 text-sm font-bold uppercase tracking-wider text-[#FAAC0A]">
              {t("footer.follow")}
            </h3>
            <div className="flex gap-3">
              {socialLinks.map(({ href, icon: Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition-all hover:border-[#FAAC0A] hover:bg-[#FAAC0A] hover:text-[#072A52]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/50">
          © {year} {CENTARY.name}. {t("footer.rights")}.
        </div>
      </div>
    </footer>
  )
}
