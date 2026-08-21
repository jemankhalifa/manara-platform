"use client"

import { useEffect, useRef } from "react"
import QRCode from "qrcode"

export function QrDisplay({ value, size = 200 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !value) return
    QRCode.toCanvas(canvasRef.current, value, {
      width: size,
      margin: 2,
      color: { dark: "#072A52", light: "#FFFFFF" },
    }).catch(() => {})
  }, [value, size])

  if (!value) return null

  return (
    <canvas
      ref={canvasRef}
      className="rounded-2xl border-4 border-[#FAAC0A]/30 bg-white p-2 shadow-lg"
      aria-label="QR Code"
    />
  )
}
