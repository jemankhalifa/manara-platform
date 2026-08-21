"use client"

import { useMemo, useState } from "react"
import { BlockMath } from "react-katex"
import { ChevronDown, ChevronUp, Search } from "lucide-react"
import {
  arabicMathSymbolGroups,
  filterMathSymbols,
  type MathSymbolItem,
} from "@/lib/math-keyboard/arabicMathSymbols"
import { latexRoot } from "@/lib/math-keyboard/arabicMathLayout"
import { cn } from "@/lib/utils"
import "katex/dist/katex.min.css"

type Props = {
  onInsert: (symbol: string) => void
  className?: string
  defaultExpanded?: boolean
  isAr?: boolean
}

function FractionPreview({ num, den }: { num: string; den: string }) {
  return (
    <span className="katex-ltr inline-block origin-center scale-90" dir="ltr">
      <BlockMath math={`\\frac{${num}}{${den}}`} />
    </span>
  )
}

function RootPreview({ radicand, nth }: { radicand: string; nth?: string }) {
  return (
    <span className="katex-ltr inline-block origin-center scale-90" dir="ltr">
      <BlockMath math={latexRoot(radicand, nth ?? "")} />
    </span>
  )
}

function SymbolButton({
  sym,
  onInsert,
  size = "md",
}: {
  sym: MathSymbolItem
  onInsert: (value: string) => void
  size?: "sm" | "md"
}) {
  const label = sym.fraction ? (
    <FractionPreview num={sym.fraction.num} den={sym.fraction.den} />
  ) : sym.root ? (
    <RootPreview radicand={sym.root.radicand} nth={sym.root.nth} />
  ) : (
    sym.value
  )

  return (
    <button
      type="button"
      title={sym.title || sym.value.replace(/\n/g, " / ")}
      onClick={() => onInsert(sym.value)}
      className={cn(
        "rounded-md border border-[#E2E8F0] bg-white font-medium text-[#0F172A] transition-colors hover:border-sky-400 hover:bg-sky-50",
        sym.fraction || sym.root
          ? "min-h-[2.5rem] min-w-[2.25rem] px-2 py-1"
          : size === "sm"
            ? "h-7 min-w-[1.75rem] px-1.5 text-sm"
            : "h-8 min-w-[2rem] px-2 text-base",
      )}
    >
      {label}
    </button>
  )
}

export function MathSymbolPalette({
  onInsert,
  className,
  defaultExpanded = true,
  isAr = true,
}: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [activeGroupId, setActiveGroupId] = useState(arabicMathSymbolGroups[0].id)
  const [search, setSearch] = useState("")

  const searchResults = useMemo(() => filterMathSymbols(search), [search])
  const isSearchMode = search.trim().length > 0
  const activeGroup =
    arabicMathSymbolGroups.find((g) => g.id === activeGroupId) ?? arabicMathSymbolGroups[0]

  return (
    <div
      className={cn("rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]", className)}
      dir={isAr ? "rtl" : "ltr"}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white/80 px-3 py-2">
        <span className="text-xs font-semibold text-[#334155]">
          {isAr ? "لوحة الرموز والمعادلات" : "Math symbols keyboard"}
        </span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              {isAr ? "إخفاء" : "Hide"}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              {isAr ? "إظهار" : "Show"}
            </>
          )}
        </button>
      </div>

      {expanded ? (
        <>
          <div className="border-b border-[#E2E8F0] p-2">
            <div className="relative">
              <Search
                className={cn(
                  "pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]",
                  isAr ? "right-2.5" : "left-2.5",
                )}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? "بحث عن رمز أو قالب..." : "Search symbols..."}
                className={cn(
                  "w-full rounded-md border border-[#E2E8F0] py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400",
                  isAr ? "pl-3 pr-9" : "pl-9 pr-3",
                )}
              />
            </div>
            <p className="mt-1 text-[10px] text-[#64748B]">
              {isAr
                ? "اختر الرمز — يظهر الشكل مباشرة في صندوق المعادلة"
                : "Pick a symbol — it inserts into the equation box"}
            </p>
          </div>

          {isSearchMode ? (
            <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <p className="w-full py-2 text-center text-xs text-[#64748B]">
                  {isAr ? "لا توجد نتائج" : "No results"}
                </p>
              ) : (
                searchResults.map((sym) => (
                  <SymbolButton
                    key={`search-${sym.value}-${sym.title}`}
                    sym={sym}
                    onInsert={onInsert}
                    size="sm"
                  />
                ))
              )}
            </div>
          ) : (
            <>
              <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto border-b border-[#E2E8F0] p-2">
                {arabicMathSymbolGroups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setActiveGroupId(group.id)}
                    className={cn(
                      "shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                      activeGroupId === group.id
                        ? "bg-sky-600 text-white"
                        : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]",
                    )}
                  >
                    {group.label}
                    <span className="opacity-70"> ({group.symbols.length})</span>
                  </button>
                ))}
              </div>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto p-2">
                {activeGroup.symbols.map((sym, index) => (
                  <SymbolButton
                    key={`${activeGroup.id}-${index}-${sym.value}`}
                    sym={sym}
                    onInsert={onInsert}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : null}
    </div>
  )
}
