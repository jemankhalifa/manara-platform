import type { CSSProperties } from "react"

type SiteContentLike = Record<string, string | undefined> | null | undefined

const HERO_HEIGHT_VH_MIN = 10
const HERO_HEIGHT_VH_MAX = 100

/** CMS hero_min_height (vh). Returns null when unset. */
export function parseHeroMinHeightVh(sc: SiteContentLike): number | null {
  const raw = sc?.hero_min_height
  const parsed = raw !== undefined && raw !== "" ? Number(raw) : Number.NaN
  return Number.isFinite(parsed)
    ? Math.max(HERO_HEIGHT_VH_MIN, Math.min(HERO_HEIGHT_VH_MAX, parsed))
    : null
}

/** Apply configured hero minimum height (vh). */
export function heroMinHeightStyle(vh: number | null): CSSProperties | undefined {
  if (vh === null) return undefined
  return { minHeight: `${vh}vh` }
}

export const HERO_WAVE_PATHS: Record<string, string> = {
  soft: "M0,72 C180,112 360,32 540,56 C720,80 900,16 1080,48 C1260,80 1320,96 1440,88 L1440,120 L0,120 Z",
  gentle: "M0,96 C240,96 480,48 720,72 C960,96 1200,48 1440,72 L1440,120 L0,120 Z",
  deep: "M0,40 C360,120 720,20 1080,80 C1260,100 1380,90 1440,88 L1440,120 L0,120 Z",
  simple: "M0,80 L1440,80 L1440,120 L0,120 Z",
}

export type HeroWaveConfig = {
  path: string
  heightPx: number
  fill: string
}

export function parseHeroWaveConfig(
  sc: SiteContentLike,
  fallbackFill: string,
): HeroWaveConfig | null {
  if (sc?.hero_wave_enabled !== "true") return null

  const style = (sc?.hero_wave_style || "soft").trim()
  const path = HERO_WAVE_PATHS[style] || HERO_WAVE_PATHS.soft

  const heightRaw = sc?.hero_wave_height
  const heightParsed = heightRaw !== undefined && heightRaw !== "" ? Number(heightRaw) : Number.NaN
  const heightPx = Number.isFinite(heightParsed)
    ? Math.max(24, Math.min(120, heightParsed))
    : 72

  const fill = (sc?.hero_wave_color || "").trim() || fallbackFill

  return { path, heightPx, fill }
}
