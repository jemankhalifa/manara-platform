"use client"

import { useEffect, useRef, useState } from "react"
import { Calculator, ExternalLink, Loader2, X } from "lucide-react"

export const DESMOS_GRAPHING_URL_EN = "https://www.desmos.com/calculator"
export const DESMOS_GRAPHING_URL_AR = "https://www.desmos.com/calculator?lang=ar"

/** Official Desmos docs demo key (prototyping). Prefer NEXT_PUBLIC_DESMOS_API_KEY in .env.local. */
const DESMOS_DEMO_API_KEY = "dcb31709b452b1cf9dc26972add0fda6"
const DESMOS_API_VERSION = "v1.11"

function getDesmosApiKey(): string {
  const fromEnv =
    typeof process !== "undefined"
      ? (process.env.NEXT_PUBLIC_DESMOS_API_KEY || "").trim()
      : ""
  return fromEnv || DESMOS_DEMO_API_KEY
}

function desmosScriptSrc(isAr?: boolean): string {
  const key = encodeURIComponent(getDesmosApiKey())
  const lang = isAr ? "&lang=ar" : ""
  return `https://www.desmos.com/api/${DESMOS_API_VERSION}/calculator.js?apiKey=${key}${lang}`
}

export function openDesmosCalculator(isAr?: boolean) {
  if (typeof window === "undefined") return
  const url = isAr ? DESMOS_GRAPHING_URL_AR : DESMOS_GRAPHING_URL_EN
  window.open(url, "_blank", "noopener,noreferrer")
}

type DesmosCalculatorInstance = {
  destroy?: () => void
  resize?: () => void
}

type DesmosAPI = {
  GraphingCalculator: (
    element: HTMLElement,
    options?: Record<string, unknown>,
  ) => DesmosCalculatorInstance
}

declare global {
  interface Window {
    Desmos?: DesmosAPI
  }
}

let desmosLoadPromise: Promise<DesmosAPI> | null = null
let desmosLoadedSrc: string | null = null

function loadDesmosApi(isAr?: boolean): Promise<DesmosAPI> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Desmos requires a browser"))
  }
  if (window.Desmos?.GraphingCalculator) {
    return Promise.resolve(window.Desmos)
  }

  const src = desmosScriptSrc(isAr)

  if (desmosLoadPromise && desmosLoadedSrc === src) {
    return desmosLoadPromise
  }

  desmosLoadedSrc = src
  desmosLoadPromise = new Promise<DesmosAPI>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-desmos-api="1"]`)
    if (existing) {
      if (window.Desmos?.GraphingCalculator) {
        resolve(window.Desmos)
        return
      }
      existing.addEventListener("load", () => {
        if (window.Desmos?.GraphingCalculator) resolve(window.Desmos)
        else reject(new Error("Desmos API loaded without GraphingCalculator"))
      })
      existing.addEventListener("error", () => reject(new Error("Failed to load Desmos script")))
      return
    }

    const script = document.createElement("script")
    script.src = src
    script.async = true
    script.dataset.desmosApi = "1"
    script.onload = () => {
      if (window.Desmos?.GraphingCalculator) {
        resolve(window.Desmos)
      } else {
        desmosLoadPromise = null
        reject(new Error("Desmos API loaded without GraphingCalculator"))
      }
    }
    script.onerror = () => {
      desmosLoadPromise = null
      reject(new Error("Failed to load Desmos script"))
    }
    document.head.appendChild(script)
  })

  return desmosLoadPromise
}

type Props = {
  onClose: () => void
  isAr?: boolean
  className?: string
}

/**
 * Official Desmos Graphing Calculator API embed (not iframe).
 * Requires NEXT_PUBLIC_DESMOS_API_KEY in the frontend .env.local (not backend/.env).
 */
export function DesmosCalculatorPanel({ onClose, isAr, className = "" }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const calcRef = useRef<DesmosCalculatorInstance | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const openUrl = isAr ? DESMOS_GRAPHING_URL_AR : DESMOS_GRAPHING_URL_EN

  useEffect(() => {
    let cancelled = false
    let resizeObserver: ResizeObserver | null = null

    async function mount() {
      setLoading(true)
      setLoadError(false)
      try {
        const Desmos = await loadDesmosApi(isAr)
        if (cancelled || !containerRef.current) return

        try {
          calcRef.current?.destroy?.()
        } catch {
          /* ignore */
        }
        calcRef.current = null
        containerRef.current.innerHTML = ""

        const el = containerRef.current
        calcRef.current = Desmos.GraphingCalculator(el, {
          expressions: true,
          settingsMenu: true,
          zoomButtons: true,
          expressionsTopbar: true,
          border: false,
          lockViewport: false,
        })

        const resize = () => {
          try {
            calcRef.current?.resize?.()
          } catch {
            /* ignore */
          }
        }

        // Desmos needs real pixel size; layout may settle after paint
        requestAnimationFrame(() => {
          resize()
          requestAnimationFrame(resize)
        })
        window.setTimeout(resize, 50)
        window.setTimeout(resize, 250)

        resizeObserver = new ResizeObserver(() => resize())
        resizeObserver.observe(el)

        if (!cancelled) setLoading(false)
      } catch {
        if (!cancelled) {
          setLoadError(true)
          setLoading(false)
        }
      }
    }

    void mount()

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      try {
        calcRef.current?.destroy?.()
      } catch {
        /* ignore */
      }
      calcRef.current = null
    }
  }, [isAr])

  return (
    <aside
      className={`flex h-full min-h-0 w-full flex-col bg-white ${className}`}
      aria-label={isAr ? "آلة الرسم البياني" : "Graphing Calculator"}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-medex-red" />
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {isAr ? "آلة الرسم البياني" : "Graphing Calculator"}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label={isAr ? "فتح في نافذة جديدة" : "Open in new tab"}
            title={isAr ? "فتح في نافذة جديدة" : "Open in new tab"}
          >
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label={isAr ? "إغلاق الآلة" : "Close calculator"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#F8FAFC]">
        {loading && !loadError ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F8FAFC]">
            <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
          </div>
        ) : null}
        {loadError ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#F8FAFC] p-4 text-center text-sm text-[#64748B]">
            <p>{isAr ? "تعذر تحميل آلة Desmos" : "Failed to load Desmos calculator"}</p>
            <a href={openUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline">
              {isAr ? "فتح في نافذة جديدة" : "Open in new tab"}
            </a>
          </div>
        ) : null}
        {/* Absolute fill so Desmos always gets real pixel width/height from the split pane */}
        <div
          ref={containerRef}
          className={`absolute inset-0 ${loadError ? "invisible" : ""}`}
        />
      </div>
    </aside>
  )
}

/** @deprecated Use DesmosCalculatorPanel for split-screen layout */
export function DesmosCalculatorModal({
  open,
  onClose,
  isAr,
}: {
  open: boolean
  onClose: () => void
  isAr?: boolean
}) {
  if (!open) return null
  return (
    <DesmosCalculatorPanel
      isAr={isAr}
      onClose={onClose}
      className="fixed inset-y-0 start-0 z-50 w-1/2 border-e border-[#CBD5E1] shadow-xl"
    />
  )
}
