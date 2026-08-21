import { useCallback, useRef, useState } from "react"

export function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list
  }
  const next = [...list]
  const [item] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, item)
  return next
}

type DragPayload =
  | { type: "section"; id: string }
  | { type: "lesson"; sectionId: string; id: string }

export function useCourseContentDnD() {
  const dragPayload = useRef<DragPayload | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const clearDrag = useCallback(() => {
    dragPayload.current = null
    setDraggingId(null)
    setOverId(null)
  }, [])

  const startSectionDrag = useCallback(
    (sectionId: string) => (e: React.DragEvent) => {
      dragPayload.current = { type: "section", id: sectionId }
      setDraggingId(sectionId)
      e.dataTransfer.effectAllowed = "move"
      e.dataTransfer.setData("text/plain", sectionId)
    },
    []
  )

  const startLessonDrag = useCallback(
    (sectionId: string, lessonId: string) => (e: React.DragEvent) => {
      dragPayload.current = { type: "lesson", sectionId, id: lessonId }
      setDraggingId(lessonId)
      e.dataTransfer.effectAllowed = "move"
      e.dataTransfer.setData("text/plain", lessonId)
      e.stopPropagation()
    },
    []
  )

  const handleDragOver = useCallback(
    (targetId: string) => (e: React.DragEvent) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = "move"
      setOverId(targetId)
    },
    []
  )

  const handleDragLeave = useCallback(
    (targetId: string) => (e: React.DragEvent) => {
      const related = e.relatedTarget as Node | null
      if (related && e.currentTarget.contains(related)) return
      setOverId((prev) => (prev === targetId ? null : prev))
    },
    []
  )

  const handleSectionDrop = useCallback(
    (targetSectionId: string, onReorder: (fromId: string, toId: string) => void) =>
      (e: React.DragEvent) => {
        e.preventDefault()
        const payload = dragPayload.current
        if (payload?.type === "section" && payload.id !== targetSectionId) {
          onReorder(payload.id, targetSectionId)
        }
        clearDrag()
      },
    [clearDrag]
  )

  const handleLessonDrop = useCallback(
    (
      sectionId: string,
      targetLessonId: string,
      onReorder: (fromId: string, toId: string) => void
    ) =>
      (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        const payload = dragPayload.current
        if (
          payload?.type === "lesson" &&
          payload.sectionId === sectionId &&
          payload.id !== targetLessonId
        ) {
          onReorder(payload.id, targetLessonId)
        }
        clearDrag()
      },
    [clearDrag]
  )

  const isOver = useCallback((id: string) => overId === id, [overId])
  const isDraggingItem = useCallback((id: string) => draggingId === id, [draggingId])

  return {
    isDragging: draggingId !== null,
    isOver,
    isDraggingItem,
    clearDrag,
    startSectionDrag,
    startLessonDrag,
    handleDragOver,
    handleDragLeave,
    handleSectionDrop,
    handleLessonDrop,
  }
}
