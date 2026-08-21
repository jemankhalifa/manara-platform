"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"

interface VideoWatermarkProps {
  /** Primary line: student name (and phone when provided separately). */
  name?: string | null
  phone?: string | null
  /** Pre-built label; overrides name/phone when set. */
  label?: string | null
  enabled: boolean
  className?: string
}

export function buildStudentWatermarkLabel(input?: {
  name?: string | null
  phone?: string | null
  email?: string | null
} | null): string {
  if (!input) return ""
  const name = input.name?.trim()
  const phone = input.phone?.trim()
  if (name && phone) return `${name} · ${phone}`
  if (name) return name
  if (phone) return phone
  return input.email?.trim() || ""
}

export default function VideoWatermark({ name, phone, label, enabled, className = "" }: VideoWatermarkProps) {
  const [position, setPosition] = useState({ x: 20, y: 20 })
  const displayText = (label?.trim() || buildStudentWatermarkLabel({ name, phone })).trim()

  useEffect(() => {
    if (!enabled || !displayText) return
    const interval = setInterval(() => {
      setPosition({
        x: Math.random() * 70 + 10,
        y: Math.random() * 70 + 10,
      })
    }, 4000)
    return () => clearInterval(interval)
  }, [enabled, displayText])

  if (!enabled || !displayText) return null

  return (
    <motion.div
      className={`pointer-events-none absolute z-20 ${className}`}
      initial={{ opacity: 0 }}
      animate={{
        opacity: 0.75,
        left: `${position.x}%`,
        top: `${position.y}%`,
      }}
      transition={{
        left: { duration: 4, ease: "easeInOut" },
        top: { duration: 4, ease: "easeInOut" },
      }}
      style={{
        textShadow: "0 1px 3px rgba(0,0,0,0.85)",
        color: "rgba(255,255,255,0.92)",
        fontSize: "clamp(11px, 2.2vw, 15px)",
        fontWeight: 600,
        letterSpacing: "0.01em",
        whiteSpace: "nowrap",
      }}
    >
      {displayText}
    </motion.div>
  )
}
