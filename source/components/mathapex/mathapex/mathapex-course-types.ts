export type MathapexFreeVideo = {
  id: string
  title: string
  titleAr?: string
  thumbnail?: string
  url: string
}

export type MathapexCourseItem = {
  id: string
  thumbnail: string
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  courseDetailsAr: string
  courseDetailsEn: string
  termsContentAr: string
  termsContentEn: string
  freeVideos: MathapexFreeVideo[]
  previewVideo: string
  lessons: number
  price: number
  currency?: string
}

export function parseFreeVideosJson(raw?: string | null): MathapexFreeVideo[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item, index) => {
        if (!item || typeof item !== "object") return null
        const url = String((item as { url?: string }).url || "").trim()
        if (!url) return null
        const title = String((item as { title?: string }).title || "").trim()
        const titleAr = String((item as { titleAr?: string }).titleAr || "").trim()
        const thumbnail = String((item as { thumbnail?: string }).thumbnail || "").trim()
        const id = String((item as { id?: string }).id || `video-${index}`)
        return { id, title, titleAr: titleAr || undefined, thumbnail: thumbnail || undefined, url }
      })
      .filter(Boolean) as MathapexFreeVideo[]
  } catch {
    return []
  }
}

export function mapApiCourseToMathapexItem(c: Record<string, unknown>): MathapexCourseItem {
  return {
    id: String(c.id ?? c.slug ?? ""),
    thumbnail: (c.thumbnail as string) || "/course-1.png",
    titleAr: (c.titleAr as string) || (c.title as string) || "",
    titleEn: (c.titleEn as string) || (c.title as string) || "",
    descriptionAr: (c.descriptionAr as string) || "",
    descriptionEn: (c.descriptionEn as string) || (c.description as string) || "",
    courseDetailsAr: (c.courseDetailsAr as string) || "",
    courseDetailsEn: (c.courseDetails as string) || "",
    termsContentAr: (c.termsContentAr as string) || "",
    termsContentEn: (c.termsContent as string) || "",
    freeVideos: parseFreeVideosJson(c.freeVideosJson as string | undefined),
    previewVideo: String(c.previewVideo || ""),
    lessons: Number(c.lessonsCount ?? c.lessons ?? 0),
    price: Number((c.discountPrice ?? c.price) ?? 0),
    currency: ((c.currency as string) || "").trim() || undefined,
  }
}
