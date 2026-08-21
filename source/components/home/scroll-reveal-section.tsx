"use client"

import { useEffect, useRef, useState } from "react"
import { m, useInView } from "framer-motion"

type ScrollRevealSectionProps = {
  children: React.ReactNode
  enabled?: boolean
  delay?: number
  className?: string
}

export default function ScrollRevealSection({
  children,
  enabled = true,
  delay = 0,
  className,
}: ScrollRevealSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const inView = useInView(ref, { once: true, margin: "-8% 0px" })
  const [forceVisible, setForceVisible] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const timer = window.setTimeout(() => {
      setForceVisible(true)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [enabled])

  if (!enabled) {
    return <div className={className}>{children}</div>
  }

  return (
    <m.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={inView || forceVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      transition={{ type: "tween", duration: 0.55, delay, ease: "easeOut" }}
    >
      {children}
    </m.div>
  )
}
