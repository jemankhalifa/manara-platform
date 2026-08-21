"use client"

import { useMemo, useState } from "react"
import { m } from "framer-motion"
import { CalendarDays, Loader2 } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { EventCard, type PublicEventItem } from "@/components/events/event-card"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useTenantRouteGuard } from "@/lib/use-tenant-route-guard"
import { cn } from "@/lib/utils"

type FilterKey = "all" | "workshops" | "free" | "paid"

export default function EventsPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { allowed, ready } = useTenantRouteGuard("events", "events_workshops")
  const [filter, setFilter] = useState<FilterKey>("all")

  const queryParams = useMemo(() => {
    if (filter === "workshops") return { type: "WORKSHOP" as const }
    if (filter === "free") return { free: true }
    if (filter === "paid") return { free: false }
    return {}
  }, [filter])

  const { data: res, loading } = useApi(
    () => (allowed ? api.getPublicEvents(queryParams) : Promise.resolve({ data: [] })),
    { deps: [filter, allowed] }
  )

  const events: PublicEventItem[] = useMemo(() => {
    const raw = res as { data?: PublicEventItem[] } | PublicEventItem[] | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  const tabs: { key: FilterKey; label: string }[] = [
    { key: "all", label: isAr ? "الكل" : "All" },
    { key: "workshops", label: isAr ? "الورش القادمة" : "Upcoming Workshops" },
    { key: "free", label: isAr ? "فعاليات مجانية" : "Free Events" },
    { key: "paid", label: isAr ? "فعاليات مدفوعة" : "Paid Events" },
  ]

  if (!ready || !allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]" dir={dir}>
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-10 max-w-6xl">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#EB2D3C]/10 text-[#EB2D3C] mb-4">
            <CalendarDays className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-[#0F172A]">
            {isAr ? "الفعاليات والورش" : "Events & Workshops"}
          </h1>
          <p className="text-[#64748B] mt-2 max-w-xl mx-auto">
            {isAr
              ? "اكتشف الفعاليات والورش القادمة وسجّل مكانك"
              : "Discover upcoming events and workshops and reserve your spot"}
          </p>
        </m.div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-semibold transition-colors",
                filter === tab.key
                  ? "bg-[#EB2D3C] text-white"
                  : "bg-white border border-[#E2E8F0] text-[#64748B] hover:border-[#EB2D3C]/40"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : events.length === 0 ? (
          <p className="text-center text-[#94A3B8] py-16">
            {isAr ? "لا توجد فعاليات قادمة" : "No upcoming events"}
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} locale={locale} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
