import api from "@/lib/api"
import { normalizeUploadUrl } from "@/lib/utils"
import { shouldUseDrMohamedUploadBoost } from "@/lib/is-drmohamed-waleed-tenant"

const DRMOHAMED_UPLOAD_TIMEOUT_MS = 600_000

export type DrMohamedUploadKind = "video" | "pdf" | "file"

export type DrMohamedUploadResult = {
  success: boolean
  url?: string
  name?: string
  type?: string
  message?: string
}

function normalizeUploadedUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined
  return normalizeUploadUrl(raw.startsWith("/") ? raw : `/${raw}`)
}

export async function uploadDrMohamedAdminLessonFile(
  file: File,
  kind: DrMohamedUploadKind,
): Promise<DrMohamedUploadResult> {
  if (kind === "video") {
    const formData = new FormData()
    formData.append("video", file)
    const res = await api.request<{ url?: string; name?: string }>("/video/upload", {
      method: "POST",
      body: formData,
      isFormData: true,
      skipRedirectOnAuthFailure: true,
      timeoutMs: DRMOHAMED_UPLOAD_TIMEOUT_MS,
    })
    const url = normalizeUploadedUrl((res as { data?: { url?: string } }).data?.url)
    if (res.success && url) {
      return {
        success: true,
        url,
        name: (res as { data?: { name?: string } }).data?.name ?? file.name,
        type: "video",
      }
    }
    return { success: false, message: res.message || "فشل رفع الفيديو" }
  }

  const formData = new FormData()
  formData.append("file", file)
  const res = await api.request<{ url?: string; name?: string; type?: string }>("/admin/files", {
    method: "POST",
    body: formData,
    isFormData: true,
    skipRedirectOnAuthFailure: true,
    timeoutMs: DRMOHAMED_UPLOAD_TIMEOUT_MS,
  })
  const url = normalizeUploadedUrl((res as { data?: { url?: string } }).data?.url)
  if (res.success && url) {
    return {
      success: true,
      url,
      name: (res as { data?: { name?: string } }).data?.name ?? file.name,
      type: (res as { data?: { type?: string } }).data?.type,
    }
  }
  return { success: false, message: res.message || "فشل رفع الملف" }
}

export async function uploadAdminLessonFileIfBoosted(
  file: File,
  lessonType?: string,
): Promise<DrMohamedUploadResult | null> {
  if (!shouldUseDrMohamedUploadBoost()) return null
  const kind: DrMohamedUploadKind =
    lessonType === "video" ? "video" : lessonType === "pdf" ? "pdf" : "file"
  return uploadDrMohamedAdminLessonFile(file, kind)
}
