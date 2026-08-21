export type ScormPackageMeta = {
  packageId: string
  launchUrl: string
  relativeLaunch: string
  version: "1.2" | "2004"
  title: string
}

export function parseScormLessonContent(content: string | null | undefined): ScormPackageMeta | null {
  if (!content?.trim()) return null
  try {
    const parsed = JSON.parse(content) as ScormPackageMeta
    if (parsed?.launchUrl && parsed?.packageId) return parsed
  } catch {
    /* ignore */
  }
  return null
}
