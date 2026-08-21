/**
 * Lesson `duration` in the database is stored in **whole minutes** (admin / instructor
 * content UIs label the field as minutes, e.g. "المدة (دقائق)").
 * Video progress and displays use **seconds** — multiply by 60 when aggregating or comparing to watch time.
 */
export function lessonDurationMinutesToSeconds(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0
  return Math.floor(minutes) * 60
}
