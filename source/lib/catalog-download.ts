import { toSameOriginUploadSrc } from "@/lib/utils"

export function resolveCompanyProfilePdfUrl(
  siteContent?: Record<string, unknown> | null
): string {
  const raw = String(siteContent?.company_profile_pdf_url ?? "").trim()
  if (!raw) return ""
  return toSameOriginUploadSrc(raw) || raw
}

export function isCatalogFeatureEnabled(
  siteContent?: Record<string, unknown> | null
): boolean {
  return String(siteContent?.catalog_enabled ?? "").toLowerCase() === "true"
}

export function triggerCatalogDownload(url: string) {
  if (typeof window === "undefined" || !url.trim()) return
  const a = document.createElement("a")
  a.href = url
  a.target = "_blank"
  a.rel = "noopener noreferrer"
  a.download = ""
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
