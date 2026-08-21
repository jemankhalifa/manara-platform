"use client"

import { useState, useEffect } from "react"

export function EventCountdown({ target, locale = "ar" }: { target: Date; locale?: string }) {
  const [diff, setDiff] = useState({ d: 0, h: 0, m: 0, s: 0, ready: false })

  useEffect(() => {
    const tick = () => {
      const now = new Date().getTime()
      const t = target.getTime() - now
      if (t <= 0) {
        setDiff({ d: 0, h: 0, m: 0, s: 0, ready: true })
        return
      }
      const d = Math.floor(t / (1000 * 60 * 60 * 24))
      const h = Math.floor((t % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const m = Math.floor((t % (1000 * 60 * 60)) / (1000 * 60))
      const s = Math.floor((t % (1000 * 60)) / 1000)
      setDiff({ d, h, m, s, ready: false })
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [target])

  const labels = locale === "ar" ? ["يوم", "ساعة", "دقيقة", "ثانية"] : ["Day", "Hr", "Min", "Sec"]
  const readyText = locale === "ar" ? "الفعالية جارية الآن" : "Happening now"

  if (diff.ready) {
    return <span className="text-emerald-600 font-bold">{readyText}</span>
  }

  return (
    <div className="flex items-center gap-1.5">
      {[diff.d, diff.h, diff.m, diff.s].map((v, i) => (
        <div key={i} className="flex flex-col items-center min-w-[2.5rem]">
          <span className="text-lg font-bold tabular-nums text-[#0F172A] bg-[#F1F5F9] rounded-lg px-2 py-1">
            {String(v).padStart(2, "0")}
          </span>
          <span className="text-[10px] text-[#94A3B8] uppercase">{labels[i]}</span>
        </div>
      ))}
    </div>
  )
}
