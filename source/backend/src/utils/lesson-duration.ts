/** Lesson.duration in Prisma is **minutes** (admin/instructor UIs). Convert to seconds for video progress and totals. */
export function lessonDurationMinutesToSeconds(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return Math.floor(minutes) * 60;
}
