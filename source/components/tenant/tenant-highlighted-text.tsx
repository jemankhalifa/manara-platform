"use client"

import { Fragment, type ReactNode } from "react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { ENTLAKA_BRAND_TERMS, isEntlakaTenant } from "@/lib/is-entlaka-tenant"

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function collectBrandTerms(
  extra: string[] | undefined,
  businessName?: string,
  siteName?: string,
): string[] {
  const terms = new Set<string>()
  for (const term of [...ENTLAKA_BRAND_TERMS, businessName || "", siteName || "", ...(extra || [])]) {
    const trimmed = String(term || "").trim()
    if (trimmed) terms.add(trimmed)
  }
  return Array.from(terms).sort((a, b) => b.length - a.length)
}

export function highlightTenantNameInText(text: string, terms: string[]): ReactNode {
  const valid = terms.map((term) => term.trim()).filter(Boolean)
  if (!text || !valid.length) return text

  const pattern = new RegExp(`(${valid.map(escapeRegExp).join("|")})`, "gi")
  const parts = text.split(pattern)
  if (parts.length === 1) return text

  return parts.map((part, index) => {
    const matched = valid.some(
      (term) => part.localeCompare(term, undefined, { sensitivity: "accent" }) === 0,
    )
    return matched ? (
      <strong key={`${part}-${index}`} className="font-bold">
        {part}
      </strong>
    ) : (
      <Fragment key={`${part}-${index}`}>{part}</Fragment>
    )
  })
}

type TenantHighlightedTextProps = {
  children: string
  className?: string
  terms?: string[]
}

/** Bold tenant brand names inside copy — Entlaka tenant only. */
export function TenantHighlightedText({ children, className, terms }: TenantHighlightedTextProps) {
  const themeCtx = useThemeConfigOptional()
  const host =
    typeof window !== "undefined"
      ? window.location.host
      : themeCtx?.config?.tenantRequestHost || ""
  const entlakaTenant = isEntlakaTenant(themeCtx?.config, host)

  if (!children) return null

  if (!entlakaTenant) {
    return className ? <span className={className}>{children}</span> : <>{children}</>
  }

  const brandTerms = collectBrandTerms(
    terms,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name,
  )
  const content = highlightTenantNameInText(children, brandTerms)

  return className ? <span className={className}>{content}</span> : <>{content}</>
}
