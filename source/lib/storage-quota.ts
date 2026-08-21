/** Tenant file size is stored in MB (`File.size`). */

export const DEFAULT_STORAGE_QUOTA_GB = 50
export const MATHAPEX_STORAGE_QUOTA_GB = 100

export type StorageStatsRaw = {
  totalFiles?: number
  totalSizeMB?: number
  byType?: Array<{ type?: string; count?: number; sizeMB?: number }>
  used?: string
  total?: string
  percent?: number
  videoCount?: number
  pdfCount?: number
  imageCount?: number
  documentCount?: number
}

export type NormalizedStorageStats = {
  used: string
  total: string
  remaining: string
  usedGB: number
  remainingGB: number
  quotaGB: number
  percent: number
  videoCount: number
  pdfCount: number
  imageCount: number
  documentCount: number
}

function formatGb(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 GB"
  if (value < 0.01) return `${value.toFixed(3)} GB`
  if (value < 10) return `${value.toFixed(2)} GB`
  return `${value.toFixed(1)} GB`
}

function countByType(byType: StorageStatsRaw["byType"], match: string): number {
  if (!Array.isArray(byType)) return 0
  const needle = match.toUpperCase()
  return byType
    .filter((row) => String(row?.type || "").toUpperCase().includes(needle))
    .reduce((sum, row) => sum + (Number(row?.count) || 0), 0)
}

export function normalizeStorageStats(
  raw: StorageStatsRaw | null | undefined,
  quotaGB: number,
): NormalizedStorageStats {
  const usedMB = Number(raw?.totalSizeMB)
  const usedGB = Number.isFinite(usedMB) ? Math.max(0, usedMB / 1024) : 0
  const remainingGB = Math.max(0, quotaGB - usedGB)
  const percent = quotaGB > 0 ? Math.min(100, Math.round((usedGB / quotaGB) * 1000) / 10) : 0

  return {
    used: formatGb(usedGB),
    total: `${quotaGB} GB`,
    remaining: formatGb(remainingGB),
    usedGB,
    remainingGB,
    quotaGB,
    percent,
    videoCount: Number(raw?.videoCount) || countByType(raw?.byType, "VIDEO"),
    pdfCount: Number(raw?.pdfCount) || countByType(raw?.byType, "PDF"),
    imageCount: Number(raw?.imageCount) || countByType(raw?.byType, "IMAGE"),
    documentCount: Number(raw?.documentCount) || countByType(raw?.byType, "DOCUMENT"),
  }
}
