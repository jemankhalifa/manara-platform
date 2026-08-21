"use client"

import React from "react"
import { Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

type Props = {
  className?: string
}

export default function LocaleToggleButton({ className = "" }: Props) {
  const { locale, setLocale } = useI18n()
  const isAr = locale === "ar"

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLocale(isAr ? "en" : "ar")}
      className={`gap-1.5 rounded-xl h-9 px-2.5 shrink-0 ${className}`}
      aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
    >
      <Globe className="w-4 h-4 shrink-0" />
      <span dir="ltr" className="text-xs font-semibold min-w-[1.75rem] text-center leading-none">
        {isAr ? "EN" : "عر"}
      </span>
    </Button>
  )
}
