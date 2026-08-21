import { toSameOriginUploadSrc } from "@/lib/utils"

/** Responsive sizes for Medex hero layout v2 (46% column, max ~664px). */
export const MEDEX_HERO_V2_IMAGE_SIZES =
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 664px"

/** Width passed to preload / optimizer for LCP hero (matches largest display size). */
export const MEDEX_HERO_V2_PRELOAD_WIDTH = 828

/** Intrinsic dimensions for aspect-ratio reservation (prevents LCP CLS). */
export const MEDEX_HERO_V2_WIDTH = 664
export const MEDEX_HERO_V2_HEIGHT = 560

export function normalizeHeroLcpSrc(url: string | null | undefined): string {
  if (!url) return ""
  return toSameOriginUploadSrc(url) || url
}

/** Category card thumbnails in home grid (~1/3 column, max ~320px displayed). */
export const HOME_CATEGORY_CARD_IMAGE_SIZES =
  "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"

export function buildHeroLcpPreloadHref(
  url: string,
  width = MEDEX_HERO_V2_PRELOAD_WIDTH,
  quality = 75,
): string {
  const src = normalizeHeroLcpSrc(url)
  if (!src) return ""
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`
}
