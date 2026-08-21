"use client"

import { useEffect, type CSSProperties, type ReactNode } from "react"
import { cairo, inter } from "@/lib/fonts"
import { cn } from "@/lib/utils"

interface CentaryShellProps {
  children: ReactNode
  className?: string
  dir?: "rtl" | "ltr"
  style?: CSSProperties
}

/** Keeps Cairo as the site font on Centary marketing pages (AR + EN). */
export function CentaryShell({ children, className, dir, style }: CentaryShellProps) {
  useEffect(() => {
    const body = document.body
    body.classList.remove(inter.className)
    body.classList.add(cairo.className)
    body.style.fontFamily = 'var(--font-cairo), "Cairo", ui-sans-serif, system-ui, sans-serif'

    return () => {
      body.style.fontFamily = ""
    }
  }, [])

  return (
    <div
      dir={dir}
      className={cn(cairo.className, "centary-site min-h-screen", className)}
      style={{
        fontFamily: 'var(--font-cairo), "Cairo", ui-sans-serif, system-ui, sans-serif',
        ...style,
      }}
    >
      {children}
    </div>
  )
}
