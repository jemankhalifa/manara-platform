"use client"

import { useState, useCallback, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  MessageSquare,
  Search,
  Send,
  Loader2,
  ShieldCheck,
  Filter,
  BookOpen,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { api } from "@/lib/api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { resolveImageUrl } from "@/lib/utils"

type Thread = {
  id: string
  content: string
  createdAt: string
  unanswered: boolean
  author: { id: string; name: string; avatar?: string | null }
  course: { id: string; title: string; titleAr?: string | null }
  replies: Array<{
    id: string
    content: string
    createdAt: string
    author: { id: string; name: string; isStaff: boolean }
  }>
}

function timeAgo(dateStr: string, isAr: boolean): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return isAr ? `منذ ${mins} د` : `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return isAr ? `منذ ${hrs} س` : `${hrs}h ago`
  return new Date(dateStr).toLocaleDateString(isAr ? "ar-EG" : "en-US")
}

export default function AdminCourseDiscussionsPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const discussionsEnabled = themeCtx?.isFeatureEnabled("course_discussions") === true

  const [threads, setThreads] = useState<Thread[]>([])
  const [stats, setStats] = useState({ total: 0, unanswered: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [unansweredOnly, setUnansweredOnly] = useState(false)
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({})
  const [replyingId, setReplyingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!discussionsEnabled) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const res = await api.getAdminCourseDiscussions({
        limit: 50,
        search: search.trim() || undefined,
        unanswered: unansweredOnly || undefined,
      })
      if (res.success) {
        setThreads((res.data as Thread[]) || [])
        const s = (res as { stats?: { total: number; unanswered: number } }).stats
        if (s) setStats(s)
      }
    } catch {
      showToast(isAr ? "تعذر التحميل" : "Failed to load", "error")
    } finally {
      setLoading(false)
    }
  }, [discussionsEnabled, search, unansweredOnly, isAr, showToast])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const handleReply = async (questionId: string) => {
    const content = replyTexts[questionId]?.trim()
    if (!content) return
    setReplyingId(questionId)
    try {
      const res = await api.replyAdminCourseDiscussion(questionId, content)
      if (res.success) {
        setReplyTexts((p) => ({ ...p, [questionId]: "" }))
        showToast(isAr ? "تم إرسال الرد" : "Reply sent", "success")
        await load()
      } else {
        showToast(res.message || "Error", "error")
      }
    } catch {
      showToast(isAr ? "خطأ" : "Error", "error")
    } finally {
      setReplyingId(null)
    }
  }

  if (!discussionsEnabled) {
    return (
      <div className="p-6 md:p-8" dir={dir}>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <p className="font-semibold">
            {isAr
              ? "ميزة مناقشة الدورة غير مفعّلة لهذه المنصة."
              : "Course discussions are not enabled for this platform."}
          </p>
          <p className="mt-2 text-sm">
            {isAr
              ? "فعّلها من لوحة السوبر أدمن → إدارة المنصة → الميزات."
              : "Enable it from Super Admin → Manage Platform → Features."}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 md:p-8 space-y-6" dir={dir}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
              <MessageSquare className="h-7 w-7 text-primary" />
              {isAr ? "أسئلة الدورات" : "Course Q&A"}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {isAr
                ? "رد على أسئلة الطلاب تحت كل دورة."
                : "Reply to student questions posted under each course."}
            </p>
          </div>
          <div className="flex gap-3">
            <Badge variant="secondary" className="text-sm px-3 py-1 text-black">
              {isAr ? `${stats.total} سؤال` : `${stats.total} questions`}
            </Badge>
            <Badge variant="outline" className="text-sm px-3 py-1 border-amber-300 text-amber-800">
              {isAr ? `${stats.unanswered} بلا رد` : `${stats.unanswered} unanswered`}
            </Badge>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 start-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "بحث في الأسئلة أو الدورات..." : "Search questions or courses..."}
              className="ps-10 rounded-xl"
            />
          </div>
          <Button
            variant={unansweredOnly ? "default" : "outline"}
            className="gap-2 rounded-xl"
            onClick={() => setUnansweredOnly((v) => !v)}
          >
            <Filter className="h-4 w-4" />
            {isAr ? "بلا رد فقط" : "Unanswered only"}
          </Button>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      ) : threads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center text-gray-500">
          {isAr ? "لا توجد أسئلة مطابقة." : "No matching questions."}
        </div>
      ) : (
        <ul className="space-y-4">
          {threads.map((thread) => {
            const courseTitle = isAr && thread.course.titleAr ? thread.course.titleAr : thread.course.title
            return (
              <li
                key={thread.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Link
                    href={`/admin/courses/${thread.course.id}/content`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    <BookOpen className="h-4 w-4" />
                    {courseTitle}
                  </Link>
                  {thread.unanswered && (
                    <Badge variant="outline" className="text-amber-700 border-amber-200">
                      {isAr ? "بانتظار الرد" : "Awaiting reply"}
                    </Badge>
                  )}
                  <span className="text-xs text-gray-400 ms-auto">{timeAgo(thread.createdAt, isAr)}</span>
                </div>

                <div className="flex gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={resolveImageUrl(thread.author.avatar || "")} />
                    <AvatarFallback>{thread.author.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#0F172A]">{thread.author.name}</p>
                    <p className="mt-2 text-sm text-[#334155] whitespace-pre-wrap">{thread.content}</p>

                    {thread.replies.length > 0 && (
                      <ul className="mt-4 space-y-2 border-s-2 border-primary/20 ps-4">
                        {thread.replies.map((r) => (
                          <li key={r.id} className="text-sm">
                            <span className="font-medium text-[#0F172A]">
                              {r.author.name}
                              {r.author.isStaff && (
                                <Badge className="ms-2 text-[10px] bg-primary/10 text-primary">
                                  <ShieldCheck className="h-3 w-3 inline me-0.5" />
                                  {isAr ? "إدارة" : "Staff"}
                                </Badge>
                              )}
                            </span>
                            <p className="text-[#475569] mt-1 whitespace-pre-wrap">{r.content}</p>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 flex gap-2">
                      <Textarea
                        value={replyTexts[thread.id] || ""}
                        onChange={(e) =>
                          setReplyTexts((p) => ({ ...p, [thread.id]: e.target.value }))
                        }
                        placeholder={isAr ? "اكتب ردك للطالب..." : "Write your reply..."}
                        className="min-h-[80px] flex-1 resize-none rounded-xl"
                        dir={dir}
                      />
                      <Button
                        className="shrink-0 self-end gap-2 rounded-xl"
                        disabled={replyingId === thread.id || !(replyTexts[thread.id]?.trim())}
                        onClick={() => handleReply(thread.id)}
                      >
                        {replyingId === thread.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        {isAr ? "إرسال الرد" : "Send reply"}
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
