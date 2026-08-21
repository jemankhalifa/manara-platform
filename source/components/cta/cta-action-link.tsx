"use client"

import Link from "next/link"
import type { ComponentPropsWithoutRef, ReactNode } from "react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { resolveWhatsAppHref } from "@/lib/whatsapp-href"
import { cn } from "@/lib/utils"

type CtaActionLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  fallbackHref?: string
  children: ReactNode
}

/** CTA button link — opens WhatsApp when feature + number are set, otherwise internal fallback. */
export function CtaActionLink({
  fallbackHref = "/register",
  className,
  children,
  ...rest
}: CtaActionLinkProps) {
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const enabled = themeCtx?.isFeatureEnabled("cta_whatsapp_link") === true
  const waHref = enabled ? resolveWhatsAppHref(sc?.cta_whatsapp_number) : ""

  if (waHref) {
    return (
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(className)}
        {...rest}
      >
        {children}
      </a>
    )
  }

  return (
    <Link href={fallbackHref} className={cn(className)} {...rest}>
      {children}
    </Link>
  )
}
