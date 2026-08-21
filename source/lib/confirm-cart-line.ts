import api from "@/lib/api"

/** Poll GET /cart after POST add — avoids redirecting before the new line is visible (caching / races). */
export async function confirmCartHasLine(opts: {
  chapterId?: string
  lessonId?: string
  categoryId?: string
}): Promise<boolean> {
  const maxAttempts = 5
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const v = await api.getCart()
    if (v.success && v.data && Array.isArray((v.data as { items?: unknown[] }).items)) {
      const items = (v.data as {
        items: Array<{ chapterId?: string | null; lessonId?: string | null; categoryId?: string | null }>
      }).items
      const match = items.some((it) =>
        opts.categoryId
          ? it.categoryId === opts.categoryId
          : opts.chapterId
            ? it.chapterId === opts.chapterId
            : opts.lessonId
              ? it.lessonId === opts.lessonId
              : false
      )
      if (match) return true
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, 150))
    }
  }
  return false
}
