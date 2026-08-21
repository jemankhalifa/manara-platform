import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Get dashboard path based on user role */
export function getDashboardPath(role?: string): string {
  switch (role?.toLowerCase()) {
    case "super_admin": return "/super-admin"
    case "admin": return "/admin"
    case "instructor": return "/instructor-dashboard"
    case "teacher": return "/teacher-dashboard"
    case "assistant": return "/assistant-dashboard"
    case "parent": return "/parent-dashboard"
    default: return "/dashboard"
  }
}

/** Get "My Courses" / courses list path based on role */
export function getMyCoursesPath(role?: string): string {
  switch (role?.toLowerCase()) {
    case "instructor": return "/instructor-dashboard/courses"
    case "teacher": return "/teacher-dashboard/classes"
    case "parent": return "/parent-dashboard/children"
    default: return "/dashboard/courses"
  }
}

/** Normalize list payloads from useApi / paginated endpoints: bare T[] or { data: T[] }. */
export function normalizeApiList<T = unknown>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)) {
    return (payload as { data: T[] }).data
  }
  return []
}

type PaginatedApiPage = {
  success: boolean
  data?: unknown
  pagination?: { total?: number }
  message?: string
}

/** Fetch every page from a paginated list endpoint (e.g. question bank). */
export async function fetchAllPaginated<T>(
  fetchPage: (page: number, limit: number) => Promise<PaginatedApiPage>,
  pageSize = 500,
): Promise<{ success: boolean; data?: T[]; message?: string }> {
  let page = 1
  const all: T[] = []
  let total: number | undefined

  while (page <= 400) {
    const res = await fetchPage(page, pageSize)
    if (!res.success) return { success: false, message: res.message }
    const chunk = normalizeApiList<T>(res.data)
    if (typeof res.pagination?.total === "number") total = res.pagination.total
    all.push(...chunk)
    if (chunk.length < pageSize) break
    if (total != null && all.length >= total) break
    page++
  }

  return { success: true, data: all }
}

/** Extract `id` from API create/update responses (`{ data: { id } }` or flattened shapes). */
export function extractApiResourceId(res: { data?: unknown; id?: string } | null | undefined): string | undefined {
  if (!res) return undefined
  const data = res.data
  if (data && typeof data === "object" && data !== null && "id" in data) {
    const id = (data as { id?: unknown }).id
    if (typeof id === "string" && id.trim()) return id
  }
  if (typeof res.id === "string" && res.id.trim()) return res.id
  return undefined
}

/** Build full URL for product file download (handles data URLs, full URLs, relative paths) */
export function getProductFileUrl(fileUrl: string | undefined | null): string {
  if (!fileUrl) return ""
  if (fileUrl.startsWith("http") || fileUrl.startsWith("data:")) return fileUrl
  const base = (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_API_URL) || "https://e.anmka.com/api"
  const origin = base.replace(/\/api\/?$/, "")
  const path = fileUrl.startsWith("/") ? fileUrl : `/${fileUrl}`
  return `${origin}${path}`
}

export const COURSE_THUMB_FALLBACK = "/course-1.png"

/** Course cover for next/image; API may send "" — coalesce to a valid public path. */
export function courseThumbnailUrl(thumbnail: unknown): string {
  const s = typeof thumbnail === "string" ? thumbnail.trim() : ""
  return s || COURSE_THUMB_FALLBACK
}

/** Strip bad trailing slashes and ensure uploads paths start with `/`. */
export function normalizeUploadUrl(url: string | null | undefined): string {
  if (!url) return ""
  let s = url.trim()
  if (!s) return ""
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:") || s.startsWith("blob:")) {
    try {
      const u = new URL(s)
      let path = u.pathname
      while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1)
      return `${u.origin}${path}${u.search || ""}`
    } catch {
      return s
    }
  }
  while (s.length > 1 && s.endsWith("/")) s = s.slice(0, -1)
  if (s.startsWith("uploads/")) return `/${s}`
  if (!s.startsWith("/") && !s.includes("://")) return `/${s.replace(/^\/+/, "")}`
  return s
}

export async function triggerProductDownload(
  productId: string,
): Promise<{ success: boolean; message?: string }> {
  if (typeof window === "undefined") return { success: false, message: "Browser required" }
  const token = localStorage.getItem("lms_token")
  const response = await fetch(`/api/v1/marketplace/products/${encodeURIComponent(productId)}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    redirect: "follow",
  })
  if (!response.ok) {
    return { success: false, message: `Download failed (${response.status})` }
  }

  const blob = await response.blob()
  const disposition = response.headers.get("content-disposition") ?? ""
  const filename = disposition.match(/filename="?([^"]+)"?/i)?.[1] ?? "download"
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return { success: true }
}

/** Resolve image/avatar URL to be usable in <img>/<Image> src.
 *  Handles: uploads/xxx paths, absolute URLs, data URIs. */
export function resolveImageUrl(url: string | null | undefined, fallback = ""): string {
  if (!url) return fallback
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:") || url.startsWith("/")) return url
  return `/${url}`
}

/**
 * For next/image: use same-origin /uploads/... so the optimizer uses an internal fetch (rewrites to the API)
 * instead of an "external" fetch to localhost:5001 (blocked unless dangerouslyAllowLocalIP).
 */
export function toSameOriginUploadSrc(url: string | null | undefined): string {
  if (!url) return ""
  const s = normalizeUploadUrl(url)
  if (!s) return ""
  if (s.startsWith("/uploads/")) return s
  if (s.startsWith("data:") || s.startsWith("blob:")) return s
  try {
    const u = new URL(s)
    if (u.pathname.startsWith("/uploads/")) {
      return u.pathname + (u.search || "")
    }
  } catch {
    /* ignore */
  }
  return resolveImageUrl(s, "")
}

/** Safely convert value to string for React rendering (handles {id, name}, {id, name, email}, etc.) */
export function safeStr(val: unknown, fallback = ""): string {
  if (val == null) return fallback
  if (typeof val === "string") return val
  if (typeof val === "number" || typeof val === "boolean") return String(val)
  if (typeof val === "object" && val !== null) {
    const o = val as Record<string, unknown>
    if (typeof o.name === "string") return o.name
    if (typeof o.email === "string") return o.email
  }
  return fallback
}
