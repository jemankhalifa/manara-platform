const PREFIX = 'vdocipher:'

/** Match backend `Lesson.videoUrl` convention: `vdocipher:<vdocipherVideoId>`. */
export function extractVdoCipherVideoId(videoUrl: string | null | undefined): string | null {
  if (!videoUrl || typeof videoUrl !== 'string') return null
  const t = videoUrl.trim()
  if (t.length < PREFIX.length + 1) return null
  if (t.slice(0, PREFIX.length).toLowerCase() !== PREFIX) return null
  const id = t.slice(PREFIX.length).trim()
  if (!id || id.length > 200) return null
  return id
}
