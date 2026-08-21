"use client"

import { Moon, Sun } from "lucide-react"
import { m } from "framer-motion"
import { cn } from "@/lib/utils"
import { useThemeMode } from "@/components/providers/ThemeModeProvider"
import { useI18n } from "@/lib/i18n"

type ThemeModeToggleProps = {
  className?: string
  variant?: "icon" | "pill"
}

export function ThemeModeToggle({ className, variant = "icon" }: ThemeModeToggleProps) {
  const { mode, toggleMode, enabled } = useThemeMode()
  const { locale } = useI18n()

  if (!enabled) return null

  const label =
    mode === "dark"
      ? locale === "ar"
        ? "الوضع الفاتح"
        : "Light mode"
      : locale === "ar"
        ? "الوضع الداكن"
        : "Dark mode"

  if (variant === "pill") {
    return (
      <m.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={toggleMode}
        className={cn(
          "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all",
          mode === "dark"
            ? "border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
            : "border-gray-200 bg-gray-50 text-gray-600 hover:border-medex-red/30 hover:bg-red-50 hover:text-medex-red",
          className
        )}
        title={label}
        aria-label={label}
      >
        {mode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        <span className="hidden sm:inline">{mode === "dark" ? (locale === "ar" ? "فاتح" : "Light") : locale === "ar" ? "داكن" : "Dark"}</span>
      </m.button>
    )
  }

  return (
    <m.button
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleMode}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-xl border transition-all",
        mode === "dark"
          ? "border-slate-600 bg-slate-800 text-amber-300 hover:bg-slate-700"
          : "border-gray-200 bg-gray-50 text-gray-500 hover:border-medex-red/30 hover:bg-red-50 hover:text-medex-red",
        className
      )}
      title={label}
      aria-label={label}
    >
      {mode === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </m.button>
  )
}
