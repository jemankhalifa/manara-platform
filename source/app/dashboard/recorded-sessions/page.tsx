"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import { Clock, Loader2, PlayCircle, Video } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Button } from "@/components/ui/button"

type RecordedSession = {
  id: string
  title: string
  type: string
  videoUrl?: string | null
  meetingUrl?: string | null
  scheduledAt?: string | Date | null
  duration?: number | null
  courseId: string
  course: { id: string; title?: string; titleAr?: string; slug?: string; thumbnail?: string }
}

export default function RecordedSessionsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("recorded_sessions") ?? false

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/dashboard")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  const { data: res, loading } = useApi(
    () => (enabled ? api.getRecordedSessions() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const sessions = (() => {
    const r = res as { data?: RecordedSession[] } | RecordedSession[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })()

  const handleWatch = (s: RecordedSession) => {
    if (s.type === "LIVE_SESSION") {
      api.claimGamificationAction("VIEW_RECAP_VIDEO", s.id).catch(() => {})
    }
  }

  if (!enabled) return null

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الجلسات المسجلة" : "Recorded Sessions"}</h2>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "شاهد التسجيلات والدروس المرئية" : "Watch past live recordings and video lessons"}</p>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : sessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <Video className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد جلسات مسجلة بعد" : "No recorded sessions yet"}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white rounded-2xl border border-[#E2E8F0]/60 overflow-hidden"
            >
              <div className="relative h-36 bg-[#F1F5F9]">
                {s.course?.thumbnail ? (
                  <Image src={s.course.thumbnail} alt="" fill className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center"><PlayCircle className="w-10 h-10 text-[#94A3B8]" /></div>
                )}
              </div>
              <div className="p-4">
                <p className="text-xs text-primary font-medium">{isAr && s.course?.titleAr ? s.course.titleAr : s.course?.title}</p>
                <h3 className="font-semibold text-[#0F172A] mt-1">{s.title}</h3>
                <div className="flex items-center gap-3 mt-2 text-xs text-[#94A3B8]">
                  {s.scheduledAt && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(s.scheduledAt).toLocaleDateString(isAr ? "ar-SA" : "en-US")}
                    </span>
                  )}
                  {s.duration ? <span>{s.duration} {isAr ? "د" : "min"}</span> : null}
                  <span>{s.type === "LIVE_SESSION" ? (isAr ? "بث مسجل" : "Live replay") : (isAr ? "فيديو" : "Video")}</span>
                </div>
                <Button asChild className="w-full mt-4 rounded-xl bg-primary hover:bg-primary-hover text-white">
                  <Link href={`/learning/${s.courseId}?lesson=${encodeURIComponent(s.id)}`} onClick={() => handleWatch(s)}>
                    <PlayCircle className="w-4 h-4 me-2" />
                    {isAr ? "مشاهدة" : "Watch"}
                  </Link>
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
