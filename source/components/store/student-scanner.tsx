"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AlertCircle, Camera, CameraOff, CheckCircle2, Loader2, QrCode, ScanLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface StudentScannerProps {
  onTokenSubmit: (token: string) => Promise<void>
  disabled?: boolean
  scanning?: boolean
  error?: string | null
  scannerElementId?: string
  autoStartCamera?: boolean
}

type ScannerInstance = {
  stop: () => Promise<void>
  clear: () => void | Promise<void>
  getState?: () => number
}

async function safeStopScanner(instance: ScannerInstance | null) {
  if (!instance) return
  try {
    const state = instance.getState?.()
    // Html5QrcodeScannerState.SCANNING = 2, PAUSED = 3
    if (state === undefined || state === 2 || state === 3) {
      await instance.stop()
    }
  } catch {
    // Scanner may already be stopped during fast unmount/remount.
  }
  try {
    await instance.clear()
  } catch {
    // Element may already be cleared.
  }
}

export function StudentScanner({
  onTokenSubmit,
  disabled,
  scanning,
  error,
  scannerElementId = "store-pos-qr-reader",
  autoStartCamera = false,
}: StudentScannerProps) {
  const [token, setToken] = useState("")
  const [cameraOpen, setCameraOpen] = useState(autoStartCamera)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const scannerBusyRef = useRef(false)
  const scannerRef = useRef<ScannerInstance | null>(null)
  const onTokenSubmitRef = useRef(onTokenSubmit)
  const disabledRef = useRef(disabled)
  const scanningRef = useRef(scanning)

  useEffect(() => {
    onTokenSubmitRef.current = onTokenSubmit
  }, [onTokenSubmit])

  useEffect(() => {
    disabledRef.current = disabled
  }, [disabled])

  useEffect(() => {
    scanningRef.current = scanning
  }, [scanning])

  const submitToken = useCallback(async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed || disabled || scanning) return
    await onTokenSubmit(trimmed)
    setToken("")
  }, [disabled, onTokenSubmit, scanning])

  useEffect(() => {
    if (!cameraOpen) {
      void safeStopScanner(scannerRef.current)
      scannerRef.current = null
      return
    }

    let cancelled = false

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode")
        if (cancelled) return

        await safeStopScanner(scannerRef.current)
        scannerRef.current = null

        const instance = new Html5Qrcode(scannerElementId) as ScannerInstance
        scannerRef.current = instance
        setCameraError(null)

        await instance.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          async (decodedText) => {
            if (scannerBusyRef.current || disabledRef.current || scanningRef.current) return
            scannerBusyRef.current = true
            try {
              await onTokenSubmitRef.current(decodedText.trim())
            } finally {
              setTimeout(() => {
                scannerBusyRef.current = false
              }, 1200)
            }
          },
          () => {}
        )
      } catch {
        if (!cancelled) {
          setCameraError("تعذر تشغيل الكاميرا. تأكد من السماح بالوصول للكاميرا.")
        }
        scannerRef.current = null
      }
    }

    void startScanner()

    return () => {
      cancelled = true
      scannerBusyRef.current = false
      const instance = scannerRef.current
      scannerRef.current = null
      void safeStopScanner(instance)
    }
  }, [cameraOpen, scannerElementId])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-[#FAAC0A]/40 bg-[#072A52] p-6 text-white shadow-lg">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
          <ScanLine className="h-5 w-5 text-[#FAAC0A]" />
          امسح كود الطالب
        </h2>

        <div className="flex gap-2">
          <Input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="الصق كود QR أو الباركود..."
            className="border-white/20 bg-white/10 text-white placeholder:text-white/40 focus-visible:ring-[#FAAC0A]"
            dir="ltr"
            autoFocus
            disabled={disabled || scanning}
            onKeyDown={(e) => e.key === "Enter" && submitToken(token)}
          />
          <Button
            onClick={() => submitToken(token)}
            disabled={disabled || scanning || !token.trim()}
            className="shrink-0 bg-[#FAAC0A] font-bold text-[#072A52] hover:bg-[#FAAC0A]/90 disabled:opacity-50"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
          </Button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCameraOpen((v) => !v)}
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            {cameraOpen ? <CameraOff className="ml-1 h-4 w-4" /> : <Camera className="ml-1 h-4 w-4" />}
            {cameraOpen ? "إيقاف الكاميرا" : "تشغيل الكاميرا"}
          </Button>
        </div>

        {cameraOpen && (
          <div className="mt-4 overflow-hidden rounded-xl bg-black/30">
            <div id={scannerElementId} className="w-full" />
          </div>
        )}

        {cameraError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/20 px-3 py-2 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {cameraError}
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/20 px-3 py-2 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {scanning && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm text-white/80">
            <Loader2 className="h-4 w-4 animate-spin" />
            جاري البحث عن الطالب...
          </div>
        )}

        <p className="mt-4 text-xs text-white/40">
          يمكنك استخدام قارئ الباركود أو لصق الكود يدوياً ثم Enter
        </p>
      </div>
    </div>
  )
}

export function ScanSuccessBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      {message}
    </div>
  )
}
