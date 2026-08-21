"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { LUCIDE_ICON_OPTIONS, resolveLucideIcon } from "@/lib/lucide-icon-map"
import { cn } from "@/lib/utils"

type LucideIconPickerProps = {
  value: string
  onChange: (iconId: string) => void
  isAr?: boolean
  className?: string
}

export function LucideIconPicker({ value, onChange, isAr, className }: LucideIconPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const SelectedIcon = resolveLucideIcon(value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return LUCIDE_ICON_OPTIONS
    return LUCIDE_ICON_OPTIONS.filter(
      (opt) => opt.id.includes(q) || opt.label.toLowerCase().includes(q),
    )
  }, [query])

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm hover:border-[#CBD5E1]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#0F172A]">
          <SelectedIcon className="h-5 w-5" />
        </span>
        <span className="flex-1 text-start text-[#0F172A]">{value || (isAr ? "اختر أيقونة" : "Pick icon")}</span>
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            aria-label={isAr ? "إغلاق" : "Close"}
            onClick={() => setOpen(false)}
          />
          <div className="absolute z-50 mt-2 w-full min-w-[280px] rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-xl">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? "بحث..." : "Search icons..."}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 ps-9 pe-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#EB2D3C]"
              />
            </div>
            <div className="grid max-h-52 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-5">
              {filtered.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => {
                    onChange(opt.id)
                    setOpen(false)
                    setQuery("")
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border p-2 text-[10px] transition-colors",
                    value === opt.id
                      ? "border-[#EB2D3C] bg-red-50 text-[#EB2D3C]"
                      : "border-transparent bg-[#F8FAFC] text-[#64748B] hover:border-[#E2E8F0]",
                  )}
                >
                  <opt.Icon className="h-5 w-5" />
                  <span className="line-clamp-1 w-full text-center">{opt.id}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
