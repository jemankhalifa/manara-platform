import api from "@/lib/api"

const STORAGE_KEY = "lms_instructors_enabled"

let inflight: Promise<boolean> | null = null

export function readInstructorsEnabledFromStorage(): boolean | null {
  if (typeof window === "undefined") return null
  const v = localStorage.getItem(STORAGE_KEY)
  if (v === null) return null
  return v === "true"
}

/**
 * Resolves the public instructors feature flag once per cold cache, sharing the
 * in-flight request between Navbar, home page, and other callers.
 */
export function fetchInstructorsEnabledDeduped(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(true)
  const stored = readInstructorsEnabledFromStorage()
  if (stored !== null) return Promise.resolve(stored)
  if (!inflight) {
    inflight = api
      .getInstructorsStatus()
      .then((res) => {
        const enabled = res.success && res.data ? res.data.enabled === true : true
        try {
          localStorage.setItem(STORAGE_KEY, String(enabled))
        } catch {
          /* ignore quota */
        }
        return enabled
      })
      .catch(() => true)
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}
