"use client"

import { useEffect, useState } from "react"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { BookOpen, Clock, GraduationCap, Award } from "lucide-react"
import { api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/utils"
import { DNESAT_COLORS } from "@/lib/dnesat"

function useCountUp(target: number, active: boolean, durationMs = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!active) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(target * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, active, durationMs])
  return value
}

function StatItem({
  label,
  target,
  active,
  icon: Icon,
}: {
  label: string
  target: number
  active: boolean
  icon: typeof BookOpen
}) {
  const value = useCountUp(target, active)
  return (
    <div className="flex flex-col items-center text-center">
      <span
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor: `${DNESAT_COLORS.primary}18`, color: DNESAT_COLORS.primary }}
      >
        <Icon className="h-6 w-6" />
      </span>
      <p className="text-3xl font-extrabold tabular-nums" style={{ color: DNESAT_COLORS.heading }}>
        {value.toLocaleString()}
        {target > 0 ? "+" : ""}
      </p>
      <p className="mt-1 text-sm font-medium" style={{ color: DNESAT_COLORS.body }}>
        {label}
      </p>
    </div>
  )
}

export function DnesatStatsSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: "-80px" })
  const [stats, setStats] = useState({
    students: 0,
    courses: 0,
    certificates: 0,
    viewingMinutes: 0,
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await api.getCourses({ status: "PUBLISHED", limit: 1 })
        const list = normalizeApiList(res.data)
        // Prefer pagination total when present
        const payload = res.data as { total?: number; meta?: { total?: number } } | unknown[] | undefined
        let total = 0
        if (payload && !Array.isArray(payload) && typeof payload === "object") {
          total = Number((payload as { total?: number }).total ?? (payload as { meta?: { total?: number } }).meta?.total ?? 0)
        }
        if (!total) total = list.length
        if (!cancelled) {
          setStats((s) => ({ ...s, courses: total || list.length }))
        }
      } catch {
        /* keep zeros */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="bg-white py-14 sm:py-16" ref={ref}>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 sm:grid-cols-4 sm:px-6">
        <StatItem label="Students" target={stats.students} active={inView} icon={GraduationCap} />
        <StatItem label="Courses" target={stats.courses} active={inView} icon={BookOpen} />
        <StatItem label="Certificates" target={stats.certificates} active={inView} icon={Award} />
        <StatItem label="Minutes of viewing" target={stats.viewingMinutes} active={inView} icon={Clock} />
      </div>
    </section>
  )
}
