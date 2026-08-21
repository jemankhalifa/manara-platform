/** Shared helpers for syncing course content (admin / teacher / instructor). */

import {
  finalizeQuizQuestionsOrder,
  type QuizQuestionOrderable,
} from "@/lib/quiz-question-order"
import { normalizeLessonVideoUrl } from "@/lib/external-video-url"

export type CourseContentLessonPayload = {
  id?: string
  title: string
  titleAr?: string
  description?: string | null
  type?: string
  duration?: number
  isFree?: boolean
  isDownloadable?: boolean
  isPublished?: boolean
  price?: number | null
  videoUrl?: string
  content?: string
  meetingProvider?: string
  meetingUrl?: string
  scheduledAt?: string
  attachments?: Array<{ id?: string; name: string; url: string; type: string }>
}

export type CourseContentChapterPayload = {
  id?: string
  title: string
  titleAr?: string
  isPublished?: boolean
  lessons: CourseContentLessonPayload[]
}

export type CourseContentSectionLike = {
  id: string
  title: string
  isPublished?: boolean
  lessons: Array<{
    id: string
    title: string
    description?: string
    type: string
    duration?: number
    isFree?: boolean
    isDownloadable?: boolean
    isPublished?: boolean
    price?: number | null
    videoSource?: string
    content?: string
    meetingProvider?: string
    meetingUrl?: string
    scheduledAt?: string
    attachments?: Array<{ id?: string; name: string; url: string; type: string }>
  }>
}

export function buildCourseContentChapters(
  sections: CourseContentSectionLike[],
  options?: { includeLiveFields?: boolean; includeAttachments?: boolean },
): CourseContentChapterPayload[] {
  const includeLive = options?.includeLiveFields !== false
  const includeAttachments = options?.includeAttachments !== false

  return sections.map((s) => ({
    id: s.id,
    title: s.title,
    titleAr: s.title,
    isPublished: s.isPublished !== false,
    lessons: s.lessons.map((l) => {
      const lessonType = l.type === "live" ? "LIVE_SESSION" : l.type === "assignment" ? "ASSIGNMENT" : l.type.toUpperCase()
      const price =
        typeof l.price === "number" && Number.isFinite(l.price) && l.price >= 0 ? l.price : null
      const payload: CourseContentLessonPayload = {
        id: l.id,
        title: l.title,
        titleAr: l.title,
        description: (l.description ?? "").trim() || null,
        type: lessonType,
        duration: l.duration,
        isFree: l.isFree,
        isDownloadable: l.isDownloadable,
        isPublished: l.isPublished !== false,
        price,
        videoUrl:
          l.type !== "live"
            ? normalizeLessonVideoUrl(l.videoSource) || l.videoSource || undefined
            : undefined,
        content: l.content || undefined,
      }
      if (includeLive) {
        payload.meetingProvider = l.type === "live" ? l.meetingProvider || "zoom" : undefined
        payload.meetingUrl = l.type === "live" ? l.meetingUrl : undefined
        payload.scheduledAt =
          l.type === "live" && l.scheduledAt ? new Date(l.scheduledAt).toISOString() : undefined
      }
      if (includeAttachments && l.attachments?.length) {
        payload.attachments = l.attachments.map((a) => ({
          id: a.id,
          name: a.name,
          url: a.url,
          type: a.type || "OTHER",
        }))
      }
      return payload
    }),
  }))
}

export function mergePendingQuizLessonContent<
  T extends CourseContentSectionLike & { lessons: Array<{ id: string; type: string; content?: string }> },
>(
  sections: T[],
  editing: { sectionId: string; lessonId: string; type: string } | null,
  quizQuestions: unknown[],
  quizSettings: unknown,
  options?: { questionReorderEnabled?: boolean },
): T[] {
  if (!editing || editing.type !== "quiz") return sections
  const orderedQuestions = finalizeQuizQuestionsOrder(
    (Array.isArray(quizQuestions) ? quizQuestions : []) as QuizQuestionOrderable[],
    options?.questionReorderEnabled === true,
  )
  const content = JSON.stringify({ questions: orderedQuestions, settings: quizSettings })
  return sections.map((s) =>
    s.id !== editing.sectionId
      ? s
      : {
          ...s,
          lessons: s.lessons.map((l) => (l.id !== editing.lessonId ? l : { ...l, content })),
        },
  )
}

/**
 * After content sync, server may assign new UUIDs for chapters/lessons created with
 * temporary client ids. Remap the open lesson editor onto those new ids by position
 * so modal edits (title / PDF / etc.) still flush into sections.
 */
export function remapEditingLessonAfterSync<
  TSection extends { id: string; lessons: Array<{ id: string }> },
  TLesson extends { id: string },
>(
  prevSections: TSection[],
  nextSections: TSection[],
  editing: { sectionId: string; lesson: TLesson } | null,
): { sectionId: string; lesson: TLesson } | null {
  if (!editing) return editing
  const sectionIndex = prevSections.findIndex((s) => s.id === editing.sectionId)
  if (sectionIndex < 0) return editing
  const lessonIndex = prevSections[sectionIndex].lessons.findIndex((l) => l.id === editing.lesson.id)
  if (lessonIndex < 0) return editing
  const nextSection = nextSections[sectionIndex]
  const nextLesson = nextSection?.lessons[lessonIndex]
  if (!nextSection || !nextLesson) return editing
  if (nextSection.id === editing.sectionId && nextLesson.id === editing.lesson.id) {
    return editing
  }
  return {
    sectionId: nextSection.id,
    lesson: { ...editing.lesson, id: nextLesson.id },
  }
}
