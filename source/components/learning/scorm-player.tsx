"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { Loader2 } from "lucide-react"
import { api } from "@/lib/api"
import type { ScormPackageMeta } from "@/lib/scorm"

type ScormApi = {
  LMSInitialize: (param?: string) => string
  LMSFinish: (param?: string) => string
  LMSGetValue: (key: string) => string
  LMSSetValue: (key: string, value: string) => string
  LMSCommit: (param?: string) => string
  LMSGetLastError: () => string
  LMSGetErrorString: (errorCode: string) => string
  LMSGetDiagnostic: (errorCode: string) => string
}

function isLessonComplete(cmi: Record<string, string>): boolean {
  const status = cmi["cmi.core.lesson_status"] || cmi["cmi.completion_status"] || ""
  const success = cmi["cmi.core.lesson_status"] === "passed" || cmi["cmi.success_status"] === "passed"
  return success || status === "completed" || status === "passed"
}

function buildScorm12Api(
  initialCmi: Record<string, string>,
  onCommit: (cmi: Record<string, string>) => Promise<void>,
  onComplete?: () => void
): ScormApi {
  const store: Record<string, string> = { ...initialCmi }
  let initialized = false

  const commit = async () => {
    await onCommit({ ...store })
    if (isLessonComplete(store)) onComplete?.()
  }

  return {
    LMSInitialize: () => {
      if (initialized) return "false"
      initialized = true
      return "true"
    },
    LMSFinish: () => {
      if (!initialized) return "false"
      void commit()
      initialized = false
      return "true"
    },
    LMSGetValue: (key) => (initialized ? store[key] ?? "" : ""),
    LMSSetValue: (key, value) => {
      if (!initialized) return "false"
      store[key] = value
      return "true"
    },
    LMSCommit: () => {
      if (!initialized) return "false"
      void commit()
      return "true"
    },
    LMSGetLastError: () => (initialized ? "0" : "101"),
    LMSGetErrorString: () => "No error",
    LMSGetDiagnostic: () => "No error",
  }
}

type Props = {
  lessonId: string
  meta: ScormPackageMeta
  launchUrl: string
  locale?: "ar" | "en"
  onComplete?: () => void
}

export function ScormPlayer({ lessonId, meta, launchUrl, locale = "en", onComplete }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const cmiRef = useRef<Record<string, string>>({})
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const persist = useCallback(
    async (cmi: Record<string, string>) => {
      cmiRef.current = cmi
      const res = (await api.commitScormProgress(lessonId, cmi)) as {
        success?: boolean
        data?: { completed?: boolean }
      }
      if (res?.data?.completed) onCompleteRef.current?.()
    },
    [lessonId]
  )

  useEffect(() => {
    let cancelled = false
    setError(null)
    setLoading(true)

    const setup = async () => {
      try {
        const stateRes = (await api.getScormProgress(lessonId)) as {
          success?: boolean
          data?: { cmi?: Record<string, string> }
        }
        const initial = stateRes?.data?.cmi ?? {}
        if (!initial["cmi.core.lesson_status"] && !initial["cmi.completion_status"]) {
          initial["cmi.core.lesson_status"] = "incomplete"
          initial["cmi.core.lesson_mode"] = "normal"
        }
        cmiRef.current = initial

        const api12 = buildScorm12Api(initial, persist, () => onCompleteRef.current?.())
        ;(window as Window & { API?: ScormApi }).API = api12

        if (meta.version === "2004") {
          ;(window as Window & { API_1484_11?: ScormApi }).API_1484_11 = api12
        }
      } catch {
        if (!cancelled) setError(locale === "ar" ? "تعذر تحميل حزمة SCORM" : "Failed to load SCORM package")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void setup()

    return () => {
      cancelled = true
      const w = window as Window & { API?: ScormApi; API_1484_11?: ScormApi }
      delete w.API
      delete w.API_1484_11
    }
  }, [lessonId, meta.version, locale, persist])

  return (
    <div className="relative w-full bg-[#0a0a0a]">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0a0a0a]/80">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      )}
      {error ? (
        <div className="flex aspect-video w-full items-center justify-center bg-[#1a1a2e] p-6">
          <p className="text-center text-sm text-white/70">{error}</p>
        </div>
      ) : (
        <iframe
          ref={iframeRef}
          title={meta.title || "SCORM"}
          src={launchUrl}
          className="aspect-video w-full min-h-[480px] border-0 bg-white"
          allow="fullscreen; autoplay"
          onLoad={() => setLoading(false)}
        />
      )}
    </div>
  )
}
