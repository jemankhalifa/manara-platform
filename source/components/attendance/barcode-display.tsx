"use client"

import { useEffect, useRef } from "react"
import JsBarcode from "jsbarcode"

export function BarcodeDisplay({ value, height = 80 }: { value: string; height?: number }) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current || !value) return
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        width: 2,
        height,
        displayValue: true,
        fontSize: 14,
        margin: 12,
        lineColor: "#072A52",
        background: "#FFFFFF",
        textMargin: 6,
      })
    } catch {
      /* invalid barcode value */
    }
  }, [value, height])

  if (!value) return null

  return (
    <svg
      ref={svgRef}
      className="max-w-full rounded-2xl border-4 border-[#FAAC0A]/30 bg-white p-2 shadow-lg"
      aria-label="Barcode"
    />
  )
}
