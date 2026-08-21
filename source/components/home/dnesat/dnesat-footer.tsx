"use client"

import Link from "next/link"
import Image from "next/image"
import { Mail, MessageCircle, Phone } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import { resolveTenantFooterLogoUrl } from "@/lib/tenant-branding"
import { getSocialIcon } from "@/components/icons/social-icons"
import {
  DNESAT_COLORS,
  DNESAT_CONTACTS,
  DNESAT_SITE_NAME,
  DNESAT_TAGLINE,
  dnesatWhatsAppHref,
} from "@/lib/dnesat"

const usefulLinks = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/contact", label: "Contact Us" },
]

export function DnesatFooter() {
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const year = new Date().getFullYear()
  const logoSrc =
    resolveTenantFooterLogoUrl(themeCtx?.config) ||
    (themeCtx?.config?.logo_url || branding.logo || "").trim()

  const socialLinks = (themeCtx?.config?.socialMedia || [])
    .filter((s) => typeof s.url === "string" && s.url.trim() && !s.url.trim().startsWith("#"))
    .map((s) => ({
      icon: getSocialIcon(s.platform),
      href: s.url.trim(),
      label: s.platform,
    }))

  return (
    <footer style={{ backgroundColor: DNESAT_COLORS.dark, color: "#fff" }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <div className="mb-4 flex items-center gap-3">
            {logoSrc ? (
              <Image src={logoSrc} alt={DNESAT_SITE_NAME} width={48} height={48} className="h-12 w-12 object-contain" />
            ) : (
              <span
                className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-extrabold"
                style={{ backgroundColor: DNESAT_COLORS.primary }}
              >
                DNE
              </span>
            )}
            <div>
              <p className="font-extrabold">{DNESAT_SITE_NAME}</p>
              <p className="text-sm text-white/60">{DNESAT_TAGLINE}</p>
            </div>
          </div>
          {socialLinks.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socialLinks.map((s) => {
                const Icon = s.icon
                return (
                  <a
                    key={s.href + s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                    aria-label={s.label}
                  >
                    {Icon ? <Icon className="h-4 w-4" /> : null}
                  </a>
                )
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/80">Useful Links</h3>
          <ul className="space-y-2">
            {usefulLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-white/70 hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/80">Contacts</h3>
            <ul className="space-y-2 text-sm text-white/70">
              <li>
                <a href={dnesatWhatsAppHref(DNESAT_CONTACTS.whatsapp)} className="inline-flex items-center gap-2 hover:text-white" target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" /> WhatsApp: {DNESAT_CONTACTS.whatsapp}
                </a>
              </li>
              <li>
                <a href={dnesatWhatsAppHref(DNESAT_CONTACTS.whatsappBusiness)} className="inline-flex items-center gap-2 hover:text-white" target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" /> WhatsApp Business: {DNESAT_CONTACTS.whatsappBusiness}
                </a>
              </li>
              <li>
                <a href={`mailto:${DNESAT_CONTACTS.email}`} className="inline-flex items-center gap-2 hover:text-white">
                  <Mail className="h-4 w-4" /> Email: {DNESAT_CONTACTS.email}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/80">
              Contact Saudi Arabia & Gulf region
            </h3>
            <ul className="space-y-2 text-sm text-white/70">
              <li>
                <a href={dnesatWhatsAppHref(DNESAT_CONTACTS.gulfWhatsapp)} className="inline-flex items-center gap-2 hover:text-white" target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" /> WhatsApp Business: {DNESAT_CONTACTS.gulfWhatsapp}
                </a>
              </li>
              <li>
                <a href={`tel:${DNESAT_CONTACTS.gulfPhone}`} className="inline-flex items-center gap-2 hover:text-white">
                  <Phone className="h-4 w-4" /> Phone: {DNESAT_CONTACTS.gulfPhone}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50">
        Copyright {year} dnesat.. All Rights Reserved. Powered by Anmka.
      </div>
    </footer>
  )
}
