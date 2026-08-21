"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  buildCourseContentChapters,
  mergePendingQuizLessonContent,
  type CourseContentSectionLike,
} from "@/lib/course-content-payload"

export type AutosaveStatus = "idle" | "pending" | "saving" | "saved" | "error"

export type CourseContentSaveResult = { ok: boolean; message?: string }

type Options<T extends CourseContentSectionLike> = {
  courseId: string
  sections: T[]
  contentLoaded: boolean
  debounceMs?: number
  editingQuiz?: {
    sectionId: string
    lessonId: string
    type: string
    questions: unknown[]
    settings: unknown
  } | null
  sync: (
    courseId: string,
    chapters: ReturnType<typeof buildCourseContentChapters>,
  ) => Promise<{ success: boolean; data?: unknown; message?: string }>
  onSectionsSynced?: (data: unknown, syncedSections: T[]) => void
  buildOptions?: Parameters<typeof buildCourseContentChapters>[1]
  /** MathApex-only: preserve manual quiz question order on autosave. */
  questionReorderEnabled?: boolean
  /** Include unsaved lesson-modal edits (quiz, title, visibility, etc.) in every save. */
  getSectionsSnapshot?: () => T[]
  /** Serialized open-lesson draft; bumps when modal edits change so autosave detects them. */
  draftFingerprint?: string
}

export function useCourseContentAutosave<T extends CourseContentSectionLike>({
  courseId,
  sections,
  contentLoaded,
  debounceMs = 1500,
  editingQuiz,
  sync,
  onSectionsSynced,
  buildOptions,
  questionReorderEnabled = false,
  getSectionsSnapshot,
  draftFingerprint = "",
}: Options<T>) {
  const [status, setStatus] = useState<AutosaveStatus>("idle")
  const [lastError, setLastError] = useState<string | undefined>(undefined)
  const inFlightSaveRef = useRef<Promise<CourseContentSaveResult> | null>(null)
  const saveChainRef = useRef<Promise<CourseContentSaveResult>>(Promise.resolve({ ok: true }))
  const lastSavedHashRef = useRef<string | null>(null)

  // Keep unstable parent identities out of runSave deps so the debounce timer is not reset every render.
  const editingQuizRef = useRef(editingQuiz)
  editingQuizRef.current = editingQuiz
  const syncRef = useRef(sync)
  syncRef.current = sync
  const onSectionsSyncedRef = useRef(onSectionsSynced)
  onSectionsSyncedRef.current = onSectionsSynced
  const buildOptionsRef = useRef(buildOptions)
  buildOptionsRef.current = buildOptions
  const getSectionsSnapshotRef = useRef(getSectionsSnapshot)
  getSectionsSnapshotRef.current = getSectionsSnapshot
  const sectionsRef = useRef(sections)
  sectionsRef.current = sections
  const questionReorderEnabledRef = useRef(questionReorderEnabled)
  questionReorderEnabledRef.current = questionReorderEnabled

  const resolveSections = useCallback((sectionsOverride?: T[]) => {
    return sectionsOverride ?? getSectionsSnapshotRef.current?.() ?? sectionsRef.current
  }, [])

  const mergedSections = useMemo(
    () =>
      mergePendingQuizLessonContent(
        resolveSections(),
        editingQuiz
          ? { sectionId: editingQuiz.sectionId, lessonId: editingQuiz.lessonId, type: editingQuiz.type }
          : null,
        editingQuiz?.questions ?? [],
        editingQuiz?.settings ?? {},
        { questionReorderEnabled },
      ),
    // editingQuiz identity changes every parent render; hash stability comes from its contents via sections/questions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      resolveSections,
      sections,
      draftFingerprint,
      editingQuiz?.sectionId,
      editingQuiz?.lessonId,
      editingQuiz?.questions,
      editingQuiz?.settings,
      questionReorderEnabled,
    ],
  )

  const payloadHash = useMemo(
    () => JSON.stringify(buildCourseContentChapters(mergedSections, buildOptionsRef.current)),
    [mergedSections],
  )

  const contentBaselinedRef = useRef(false)
  useEffect(() => {
    if (!contentLoaded || contentBaselinedRef.current) return
    contentBaselinedRef.current = true
    lastSavedHashRef.current = payloadHash
    setStatus("saved")
  }, [contentLoaded, payloadHash])

  const runSave = useCallback(
    async (
      sectionsOverride?: T[],
      options?: { force?: boolean },
    ): Promise<CourseContentSaveResult> => {
      if (!courseId || !contentLoaded) {
        return { ok: false, message: "Content not loaded yet" }
      }

      const executeSave = async (): Promise<CourseContentSaveResult> => {
        const editing = editingQuizRef.current
        const merged = mergePendingQuizLessonContent(
          resolveSections(sectionsOverride),
          editing
            ? {
                sectionId: editing.sectionId,
                lessonId: editing.lessonId,
                type: editing.type,
              }
            : null,
          editing?.questions ?? [],
          editing?.settings ?? {},
          { questionReorderEnabled: questionReorderEnabledRef.current },
        )
        const chapters = buildCourseContentChapters(merged, buildOptionsRef.current)
        const hash = JSON.stringify(chapters)
        if (!options?.force && hash === lastSavedHashRef.current) {
          setStatus("saved")
          return { ok: true }
        }

        setStatus("saving")
        setLastError(undefined)
        try {
          const res = await syncRef.current(courseId, chapters)
          if (res.success) {
            lastSavedHashRef.current = hash
            setStatus("saved")
            setLastError(undefined)
            // Only remap from server when nothing newer is pending — otherwise a
            // slow sync response can overwrite a visibility toggle the user just made.
            const latestHash = JSON.stringify(
              buildCourseContentChapters(resolveSections(), buildOptionsRef.current),
            )
            if (res.data && latestHash === hash) onSectionsSyncedRef.current?.(res.data, merged)
            return { ok: true }
          }
          const message = res.message || "Failed to save content"
          setStatus("error")
          setLastError(message)
          return { ok: false, message }
        } catch {
          const message = "Network error while saving content"
          setStatus("error")
          setLastError(message)
          return { ok: false, message }
        }
      }

      const chained = saveChainRef.current.then(executeSave, executeSave)
      saveChainRef.current = chained.then(
        () => ({ ok: true }),
        () => ({ ok: false }),
      )
      inFlightSaveRef.current = chained
      try {
        return await chained
      } finally {
        if (inFlightSaveRef.current === chained) {
          inFlightSaveRef.current = null
        }
      }
    },
    [contentLoaded, courseId, resolveSections],
  )

  useEffect(() => {
    if (!contentLoaded) return
    if (payloadHash === lastSavedHashRef.current) {
      setStatus((s) => (s === "pending" ? "saved" : s))
      return
    }
    setStatus("pending")
    const timer = window.setTimeout(() => {
      void runSave()
    }, debounceMs)
    return () => window.clearTimeout(timer)
  }, [payloadHash, contentLoaded, debounceMs, runSave])

  const saveNow = useCallback(
    async (sectionsOverride?: T[], options?: { force?: boolean }) =>
      runSave(sectionsOverride, options),
    [runSave],
  )

  useEffect(() => {
    if (!contentLoaded) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (status === "pending" || status === "saving") {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [contentLoaded, status])

  return { status, lastError, saveNow }
}
