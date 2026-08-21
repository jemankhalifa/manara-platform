import api from "@/lib/api"
import { normalizeUploadUrl } from "@/lib/utils"

export type PlatformUploadScope = "admin" | "instructor"

export function extractUploadUrl(res: unknown): string | null {
  if (!res || typeof res !== "object") return null
  const payload = res as Record<string, unknown>
  if (payload.success === false) return null
  if (typeof payload.url === "string" && payload.url.trim()) return payload.url.trim()
  const data = payload.data
  if (data && typeof data === "object") {
    const url = (data as Record<string, unknown>).url
    if (typeof url === "string" && url.trim()) return url.trim()
  }
  return null
}

export async function uploadPlatformFile(
  file: File,
  scope: PlatformUploadScope = "admin"
): Promise<string | null> {
  const fd = new FormData()
  fd.append("file", file)
  const res =
    scope === "instructor" ? await api.uploadInstructorFile(fd) : await api.uploadAdminFile(fd)
  const raw = extractUploadUrl(res)
  return raw ? normalizeUploadUrl(raw) : null
}
