"use client"

import { useCallback, useState } from "react"
import { Calculator, X } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  onClose: () => void
  isAr?: boolean
  className?: string
}

type Op = "+" | "-" | "×" | "÷"

function parseDisplay(value: string): number {
  const n = Number.parseFloat(value)
  return Number.isFinite(n) ? n : 0
}

function formatDisplay(value: number): string {
  if (!Number.isFinite(value)) return "Error"
  const rounded = Math.round(value * 1e10) / 1e10
  return String(rounded)
}

function applyOp(a: number, b: number, op: Op): number {
  switch (op) {
    case "+":
      return a + b
    case "-":
      return a - b
    case "×":
      return a * b
    case "÷":
      return b === 0 ? Number.NaN : a / b
    default:
      return b
  }
}

const BTN =
  "flex h-12 items-center justify-center rounded-xl text-lg font-semibold transition active:scale-95"
const BTN_NUM = `${BTN} bg-white text-[#0F172A] hover:bg-[#F8FAFC] border border-[#E2E8F0]`
const BTN_OP = `${BTN} bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE] border border-[#BFDBFE]`
const BTN_ACTION = `${BTN} bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] border border-[#E2E8F0]`
const BTN_EQUAL = `${BTN} bg-medex-red text-white hover:bg-medex-red-dark border border-medex-red`

export function SimpleCalculatorPanel({ onClose, isAr, className = "" }: Props) {
  const [display, setDisplay] = useState("0")
  const [stored, setStored] = useState<number | null>(null)
  const [pendingOp, setPendingOp] = useState<Op | null>(null)
  const [replaceDisplay, setReplaceDisplay] = useState(false)

  const clearAll = useCallback(() => {
    setDisplay("0")
    setStored(null)
    setPendingOp(null)
    setReplaceDisplay(false)
  }, [])

  const inputDigit = useCallback(
    (digit: string) => {
      setDisplay((prev) => {
        if (replaceDisplay || prev === "Error") {
          setReplaceDisplay(false)
          return digit
        }
        if (prev === "0" && digit !== ".") return digit
        if (prev.includes(".") && digit === ".") return prev
        return prev + digit
      })
    },
    [replaceDisplay],
  )

  const inputDot = useCallback(() => {
    setDisplay((prev) => {
      if (replaceDisplay || prev === "Error") {
        setReplaceDisplay(false)
        return "0."
      }
      return prev.includes(".") ? prev : `${prev}.`
    })
  }, [replaceDisplay])

  const backspace = useCallback(() => {
    setReplaceDisplay(false)
    setDisplay((prev) => {
      if (prev === "Error") return "0"
      if (prev.length <= 1) return "0"
      return prev.slice(0, -1)
    })
  }, [])

  const chooseOp = useCallback(
    (op: Op) => {
      const current = parseDisplay(display)
      if (stored !== null && pendingOp && !replaceDisplay) {
        const result = applyOp(stored, current, pendingOp)
        const next = formatDisplay(result)
        setDisplay(next)
        setStored(parseDisplay(next))
      } else {
        setStored(current)
      }
      setPendingOp(op)
      setReplaceDisplay(true)
    },
    [display, pendingOp, replaceDisplay, stored],
  )

  const equals = useCallback(() => {
    if (stored === null || !pendingOp) return
    const result = applyOp(stored, parseDisplay(display), pendingOp)
    setDisplay(formatDisplay(result))
    setStored(null)
    setPendingOp(null)
    setReplaceDisplay(true)
  }, [display, pendingOp, stored])

  const toggleSign = useCallback(() => {
    setReplaceDisplay(false)
    setDisplay((prev) => {
      if (prev === "0" || prev === "Error") return prev
      return prev.startsWith("-") ? prev.slice(1) : `-${prev}`
    })
  }, [])

  const percent = useCallback(() => {
    setReplaceDisplay(false)
    setDisplay((prev) => formatDisplay(parseDisplay(prev) / 100))
  }, [])

  return (
    <aside
      className={cn("flex min-h-0 flex-col bg-[#F8FAFC]", className)}
      aria-label={isAr ? "آلة حاسبة" : "Calculator"}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-medex-red" />
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {isAr ? "آلة حاسبة" : "Calculator"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          aria-label={isAr ? "إغلاق الآلة" : "Close calculator"}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        <div
          dir="ltr"
          className="mb-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-5 text-end text-3xl font-bold tracking-tight text-[#0F172A] shadow-sm"
        >
          {display}
        </div>

        <div className="grid flex-1 grid-cols-4 gap-2">
          <button type="button" className={BTN_ACTION} onClick={clearAll}>
            C
          </button>
          <button type="button" className={BTN_ACTION} onClick={toggleSign}>
            ±
          </button>
          <button type="button" className={BTN_ACTION} onClick={percent}>
            %
          </button>
          <button type="button" className={BTN_OP} onClick={() => chooseOp("÷")}>
            ÷
          </button>

          {["7", "8", "9"].map((d) => (
            <button key={d} type="button" className={BTN_NUM} onClick={() => inputDigit(d)}>
              {d}
            </button>
          ))}
          <button type="button" className={BTN_OP} onClick={() => chooseOp("×")}>
            ×
          </button>

          {["4", "5", "6"].map((d) => (
            <button key={d} type="button" className={BTN_NUM} onClick={() => inputDigit(d)}>
              {d}
            </button>
          ))}
          <button type="button" className={BTN_OP} onClick={() => chooseOp("-")}>
            −
          </button>

          {["1", "2", "3"].map((d) => (
            <button key={d} type="button" className={BTN_NUM} onClick={() => inputDigit(d)}>
              {d}
            </button>
          ))}
          <button type="button" className={BTN_OP} onClick={() => chooseOp("+")}>
            +
          </button>

          <button type="button" className={cn(BTN_NUM, "col-span-2")} onClick={() => inputDigit("0")}>
            0
          </button>
          <button type="button" className={BTN_NUM} onClick={inputDot}>
            .
          </button>
          <button type="button" className={BTN_EQUAL} onClick={equals}>
            =
          </button>
        </div>

        <button type="button" className={cn(BTN_ACTION, "mt-2 h-10 text-sm")} onClick={backspace}>
          {isAr ? "مسح رقم" : "Backspace"}
        </button>
      </div>
    </aside>
  )
}
