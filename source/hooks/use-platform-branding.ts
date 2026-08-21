"use client"

import { useEffect, useMemo, useState } from "react"
import {
  BRANDING_CACHE_CLEARED_EVENT,
  BRANDING_STORAGE_REVISION_KEY,
  TENANT_THEME_REFRESH_EVENT,
  fetchPlatformBranding,
  getDefaultBranding,
  type PlatformBranding,
} from "@/lib/platform-config"
import { toSameOriginUploadSrc } from "@/lib/utils"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { resolveTenantNavbarLogoUrl } from "@/lib/tenant-branding"

/**
 * Platform branding: merges tenant theme (`/api/v1/tenant/config`) with
 * optional legacy backend `/settings/branding` when available.
 */
export function usePlatformBranding() {
  const themeCtx = useThemeConfigOptional()
  const [remote, setRemote] = useState<PlatformBranding>(() => getDefaultBranding())

  useEffect(() => {
    let cancelled = false
    const load = () => {
      fetchPlatformBranding()
        .then((data) => {
          if (!cancelled) setRemote(data)
        })
        .catch(() => {
          if (!cancelled) setRemote(getDefaultBranding())
        })
    }
    load()
    const onCleared = () => {
      if (!cancelled) load()
    }
    const onTenantThemeRefresh = () => {
      if (!cancelled) load()
    }
    const onStorageRevision = (e: StorageEvent) => {
      if (e.key === BRANDING_STORAGE_REVISION_KEY && !cancelled) load()
    }
    window.addEventListener(BRANDING_CACHE_CLEARED_EVENT, onCleared)
    window.addEventListener(TENANT_THEME_REFRESH_EVENT, onTenantThemeRefresh)
    window.addEventListener("storage", onStorageRevision)
    return () => {
      cancelled = true
      window.removeEventListener(BRANDING_CACHE_CLEARED_EVENT, onCleared)
      window.removeEventListener(TENANT_THEME_REFRESH_EVENT, onTenantThemeRefresh)
      window.removeEventListener("storage", onStorageRevision)
    }
  }, [])

  const branding = useMemo((): PlatformBranding => {
    const remoteName = (remote.platformName ?? "").trim()
    const remoteLogo = (remote.logo ?? "").trim()
    const normalizedRemoteLogo = remoteLogo ? toSameOriginUploadSrc(remoteLogo) || remoteLogo : ""
    const safeRemoteLogo = normalizedRemoteLogo === "/scholigo-logo.png" ? "" : normalizedRemoteLogo

    // While tenant theme is still resolving, still show Admin → Branding if we already fetched it.
    const isUnresolved = themeCtx != null && !themeCtx.ready
    if (isUnresolved) {
      return {
        ...getDefaultBranding(),
        ...remote,
        platformName: remoteName,
        logo: safeRemoteLogo,
        contactPhone: "",
        contactEmail: "",
        contactAddress: "",
      }
    }

    const rawLogo = resolveTenantNavbarLogoUrl(themeCtx?.config)
    const trimmed = typeof rawLogo === "string" ? rawLogo.trim() : ""
    const tenantLogo = trimmed ? toSameOriginUploadSrc(trimmed) || trimmed : ""
    const siteName = (themeCtx?.config.siteContent?.site_name ?? "").trim()
    const themeName = (themeCtx?.config.business_name ?? "").trim()

    const tenantPhone = (themeCtx?.config?.contactPhone ?? "").trim()
    const tenantEmail = (themeCtx?.config?.contactEmail ?? "").trim()
    const tenantAddress = (themeCtx?.config?.address ?? "").trim()

    // Tenant identity must come from tenant config first; /settings/branding can be global.
    const platformName = siteName || themeName || remoteName

    // Tenant logo should win on tenant apps; fall back to branding endpoint logo.
    const logo = tenantLogo || safeRemoteLogo

    return {
      ...remote,
      platformName,
      logo,
      // On tenant sites, contact fields come only from tenant config (no global branding fallback).
      contactPhone: tenantPhone,
      contactEmail: tenantEmail,
      contactAddress: tenantAddress,
    }
  }, [
    remote,
    themeCtx?.ready,
    themeCtx?.config.business_name,
    themeCtx?.config.logo_url,
    themeCtx?.config.siteContent?.navbar_logo_url,
    themeCtx?.config.siteContent?.footer_logo_url,
    themeCtx?.config.siteContent?.site_name,
    themeCtx?.config?.contactPhone,
    themeCtx?.config?.contactEmail,
    themeCtx?.config?.address,
  ])

  const loading = (themeCtx?.loading ?? false) || (themeCtx != null && !themeCtx.ready)

  return { branding, loading }
}
