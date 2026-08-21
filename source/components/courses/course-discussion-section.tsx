"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { MessageCircle, Send, Loader2, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api"
import { useStore } from "@/lib/store"
import { cn, resolveImageUrl } from "@/lib/utils"

type DiscussionAuthor = {
  id: string
  name: string
  avatar?: string | null
  role: string
  isStaff: boolean
}

type DiscussionReply = {
  id: string
  content: string
  createdAt: string
  author: DiscussionAuthor
}

type DiscussionThread = {
  id: string
  content: string
  createdAt: string
  author: DiscussionAuthor
  replies: DiscussionReply[]
  unanswered: boolean
}

function timeAgo(dateStr: string, isAr: boolean): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return isAr ? "الآن" : "Just now"
  if (mins < 60) return isAr ? `منذ ${mins} د` : `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return isAr ? `منذ ${hrs} س` : `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return isAr ? `منذ ${days} ي` : `${days}d ago`
}

export function CourseDiscussionSection({
  courseId,
  locale,
  dir,
  canPostHint,
  compact,
}: {
  courseId: string
  locale: string
  dir: "ltr" | "rtl"
  /** When false, show enroll/login prompts instead of post form */
  canPostHint?: boolean
  compact?: boolean
}) {
  const isAr = locale === "ar"
  const { isLoggedIn, user, showToast } = useStore()
  const [threads, setThreads] = useState<DiscussionThread[]>([])
  const [canPost, setCanPost] = useState(false)
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)
  const [questionText, setQuestionText] = useState("")
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({})
  const [replyingId, setReplyingId] = useState<string | null>(null)

  const isStaffUser =
    user?.role === "ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.role === "INSTRUCTOR" ||
    user?.role === "TEACHER"

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getCourseDiscussions(courseId)
      if (res.success && res.data) {
        setThreads(res.data.threads || [])
        setCanPost(!!res.data.canPost)
      }
    } catch {
      showToast(isAr ? "تعذر تحميل المناقشة" : "Failed to load discussions", "error")
    } finally {
      setLoading(false)
    }
  }, [courseId, isAr, showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleAsk = async () => {
    if (!questionText.trim()) return
    setPosting(true)
    try {
      const res = await api.postCourseDiscussion(courseId, questionText.trim())
      if (res.success) {
        setQuestionText("")
        showToast(isAr ? "تم إرسال سؤالك" : "Question posted", "success")
        await load()
      } else {
        showToast(res.message || "Error", "error")
      }
    } catch {
      showToast(isAr ? "خطأ" : "Error", "error")
    } finally {
      setPosting(false)
    }
  }

  const handleStaffReply = async (parentId: string) => {
    const text = replyTexts[parentId]?.trim()
    if (!text) return
    setReplyingId(parentId)
    try {
      const res = await api.postCourseDiscussion(courseId, text, parentId)
      if (res.success) {
        setReplyTexts((p) => ({ ...p, [parentId]: "" }))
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

  const handleDelete = async (id: string) => {
    try {
      const res = await api.deleteCourseDiscussion(id)
      if (res.success) await load()
      else showToast(res.message || "Error", "error")
    } catch {
      showToast(isAr ? "خطأ" : "Error", "error")
    }
  }

  const showPostForm = canPost && (canPostHint !== false)

  return (
    <div className={cn("space-y-4", compact ? "" : "rounded-[20px] border border-gray-100 bg-white p-6 shadow-sm")} dir={dir}>
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-bold text-gray-900">
          {isAr ? "أسئلة ونقاش الدورة" : "Course Q&A"}
        </h3>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {showPostForm && !isStaffUser ? (
            <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
              <Textarea
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder={isAr ? "اكتب سؤالك هنا..." : "Ask your question..."}
                className="min-h-[100px] resize-none rounded-xl border-gray-200 bg-white"
                dir={dir}
              />
              <div className="mt-3 flex justify-end">
                <Button
                  onClick={handleAsk}
                  disabled={posting || !questionText.trim()}
                  className="gap-2 rounded-xl"
                >
                  {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {isAr ? "نشر السؤال" : "Post question"}
                </Button>
              </div>
            </div>
          ) : !isStaffUser ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
              {!isLoggedIn
                ? isAr
                  ? "سجّل الدخول واشترك في الدورة لطرح الأسئلة."
                  : "Sign in and enroll in this course to ask questions."
                : isAr
                  ? "اشترك في الدورة لطرح الأسئلة ومتابعة الردود."
                  : "Enroll in this course to ask questions and join the discussion."}
              {!isLoggedIn && (
                <Link href={`/login?returnUrl=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : `/courses/${courseId}`)}`} className="ms-2 font-semibold text-primary hover:underline">
                  {isAr ? "تسجيل الدخول" : "Sign in"}
                </Link>
              )}
            </p>
          ) : null}

          {threads.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              {isAr ? "لا توجد أسئلة بعد. كن أول من يسأل!" : "No questions yet. Be the first to ask!"}
            </p>
          ) : (
            <ul className="space-y-4">
              {threads.map((thread) => (
                <li key={thread.id} className="rounded-2xl border border-gray-100 p-4">
                  <div className="flex gap-3">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={resolveImageUrl(thread.author.avatar || "")} />
                      <AvatarFallback>{thread.author.name?.[0] || "?"}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gray-900">{thread.author.name}</span>
                        {thread.author.isStaff && (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <ShieldCheck className="h-3 w-3" />
                            {isAr ? "فريق المنصة" : "Staff"}
                          </Badge>
                        )}
                        {thread.unanswered && (
                          <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">
                            {isAr ? "بانتظار الرد" : "Awaiting reply"}
                          </Badge>
                        )}
                        <span className="text-xs text-gray-400">{timeAgo(thread.createdAt, isAr)}</span>
                        {user?.id === thread.author.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(thread.id)}
                            className="ms-auto text-gray-400 hover:text-red-600"
                            aria-label={isAr ? "حذف" : "Delete"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">{thread.content}</p>

                      {thread.replies.length > 0 && (
                        <ul className="mt-4 space-y-3 border-s-2 border-primary/20 ps-4">
                          {thread.replies.map((reply) => (
                            <li key={reply.id} className="flex gap-2">
                              <Avatar className="h-8 w-8 shrink-0">
                                <AvatarImage src={resolveImageUrl(reply.author.avatar || "")} />
                                <AvatarFallback>{reply.author.name?.[0] || "?"}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-800">{reply.author.name}</span>
                                  {reply.author.isStaff && (
                                    <Badge className="bg-primary/10 text-primary text-[10px]">
                                      {isAr ? "رد الإدارة" : "Admin reply"}
                                    </Badge>
                                  )}
                                  <span className="text-[10px] text-gray-400">{timeAgo(reply.createdAt, isAr)}</span>
                                </div>
                                <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap">{reply.content}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {isStaffUser && (
                        <div className="mt-3 flex gap-2 rounded-xl border border-primary/15 bg-primary/5 p-3">
                          <Textarea
                            value={replyTexts[thread.id] || ""}
                            onChange={(e) =>
                              setReplyTexts((p) => ({ ...p, [thread.id]: e.target.value }))
                            }
                            placeholder={isAr ? "اكتب ردك للطالب..." : "Write your reply to the student..."}
                            className="min-h-[72px] flex-1 resize-none rounded-xl border-gray-200 bg-white text-sm"
                            dir={dir}
                          />
                          <Button
                            size="sm"
                            className="shrink-0 self-end gap-1 rounded-xl"
                            disabled={replyingId === thread.id || !(replyTexts[thread.id]?.trim())}
                            onClick={() => handleStaffReply(thread.id)}
                          >
                            {replyingId === thread.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                            {isAr ? "رد" : "Reply"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
