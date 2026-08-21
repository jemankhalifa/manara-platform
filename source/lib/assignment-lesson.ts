/** Helpers for ASSIGNMENT lesson type content pointers. */

export type AssignmentLessonContent = {
  courseAssignmentId: string
}

export function parseAssignmentLessonContent(
  raw: string | null | undefined,
): AssignmentLessonContent | null {
  if (!raw?.trim()) return null
  try {
    const parsed = JSON.parse(raw) as Partial<AssignmentLessonContent>
    const id = typeof parsed.courseAssignmentId === "string" ? parsed.courseAssignmentId.trim() : ""
    if (!id) return null
    return { courseAssignmentId: id }
  } catch {
    return null
  }
}

export function serializeAssignmentLessonContent(courseAssignmentId: string): string {
  return JSON.stringify({ courseAssignmentId })
}

export function collectLinkedAssignmentIds(
  sections: Array<{ lessons: Array<{ id: string; type: string; content?: string }> }>,
  excludeLessonId?: string,
): Set<string> {
  const ids = new Set<string>()
  for (const section of sections) {
    for (const lesson of section.lessons) {
      if (excludeLessonId && lesson.id === excludeLessonId) continue
      if (String(lesson.type).toLowerCase() !== "assignment") continue
      const parsed = parseAssignmentLessonContent(lesson.content)
      if (parsed?.courseAssignmentId) ids.add(parsed.courseAssignmentId)
    }
  }
  return ids
}

export type CourseAssignmentOption = {
  id: string
  title: string
  titleAr?: string | null
  kind?: string | null
  courseId?: string
  totalPoints?: number
  opensAt?: string | null
  closesAt?: string | null
  dueDate?: string | null
  answerFileUrl?: string | null
  description?: string | null
}
