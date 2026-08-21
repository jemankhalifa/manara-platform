"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Loader2, MapPin, Navigation, Save, Search, Trash2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi } from "@/hooks/use-api"
import api from "@/lib/api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { buildOsmEmbedUrl } from "@/lib/tenant-contact-map"

type GeocodeResult = { lat: number; lng: number; label: string }

const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } }

export default function AdminContactMapPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const contactMapEnabled = themeCtx?.isFeatureEnabled("contact_map") === true

  const { data: branding, loading } = useApi<Record<string, string>>(() =>
    api.getAdminSettings("branding")
  )
  const [lat, setLat] = useState("")
  const [lng, setLng] = useState("")
  const [zoom, setZoom] = useState("15")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([])
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hydratedFromApi, setHydratedFromApi] = useState(false)

  useEffect(() => {
    if (!contactMapEnabled && themeCtx) {
      router.replace("/admin")
    }
  }, [contactMapEnabled, themeCtx, router])

  useEffect(() => {
    if (loading || hydratedFromApi || !branding) return
    setLat(String(branding.contact_map_lat ?? "").trim())
    setLng(String(branding.contact_map_lng ?? "").trim())
    setZoom(String(branding.contact_map_zoom ?? "15").trim() || "15")
    setHydratedFromApi(true)
  }, [loading, branding, hydratedFromApi])

  const latNum = Number.parseFloat(lat)
  const lngNum = Number.parseFloat(lng)
  const zoomNum = Number.parseInt(zoom, 10)
  const hasValidCoords =
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180

  const previewUrl = useMemo(() => {
    if (!hasValidCoords) return null
    const z = Number.isFinite(zoomNum) ? Math.min(20, Math.max(1, zoomNum)) : 15
    return buildOsmEmbedUrl({ lat: latNum, lng: lngNum, zoom: z })
  }, [hasValidCoords, latNum, lngNum, zoomNum])

  const runSearch = useCallback(async () => {
    const q = searchQuery.trim()
    if (q.length < 2) return
    setSearching(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/geocode?q=${encodeURIComponent(q)}`)
      const json = (await res.json()) as { results?: GeocodeResult[] }
      setSearchResults(Array.isArray(json.results) ? json.results : [])
    } catch {
      setError(isAr ? "تعذر البحث عن العنوان" : "Address search failed")
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [searchQuery, isAr])

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError(isAr ? "المتصفح لا يدعم تحديد الموقع" : "Geolocation is not supported")
      return
    }
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(String(pos.coords.latitude))
        setLng(String(pos.coords.longitude))
        setSaved(false)
      },
      () => setError(isAr ? "تعذر الحصول على موقعك" : "Could not get your location"),
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  const pickResult = (r: GeocodeResult) => {
    setLat(String(r.lat))
    setLng(String(r.lng))
    setSearchResults([])
    setSearchQuery(r.label)
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const payload: Record<string, string> = {
        contact_map_lat: hasValidCoords ? String(latNum) : "",
        contact_map_lng: hasValidCoords ? String(lngNum) : "",
        contact_map_zoom: hasValidCoords
          ? String(Number.isFinite(zoomNum) ? Math.min(20, Math.max(1, zoomNum)) : 15)
          : "",
      }
      const res = await api.updateAdminSettings("branding", payload)
      if (!res.success) {
        setError(isAr ? "فشل الحفظ" : "Save failed")
        return
      }
      setSaved(true)
      themeCtx?.refresh?.()
    } catch {
      setError(isAr ? "فشل الحفظ" : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const handleClear = async () => {
    setLat("")
    setLng("")
    setZoom("15")
    setSearchQuery("")
    setSaving(true)
    setError(null)
    try {
      const res = await api.updateAdminSettings("branding", {
        clear_contact_map: "true",
      })
      if (!res.success) {
        setError(isAr ? "فشل المسح" : "Clear failed")
        return
      }
      setSaved(true)
      await themeCtx?.refresh?.()
    } catch {
      setError(isAr ? "فشل المسح" : "Clear failed")
    } finally {
      setSaving(false)
    }
  }

  if (!contactMapEnabled && !themeCtx) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }

  if (!contactMapEnabled) return null

  return (
    <motion.div initial="initial" animate="animate" className="max-w-4xl mx-auto space-y-6 p-1">
      <motion.div variants={fadeUp}>
        <p className="text-xs font-medium text-[#64748B] mb-1">
          <Link href="/admin/settings" className="hover:text-primary">
            {isAr ? "الإعدادات" : "Settings"}
          </Link>
          {" / "}
          {isAr ? "خريطة التواصل" : "Contact map"}
        </p>
        <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
          <MapPin className="h-7 w-7 text-primary" />
          {isAr ? "موقع المنصة على الخريطة" : "Contact page map location"}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "يظهر هذا الموقع في صفحة التواصل للزوار بعد تفعيل الميزة من مدير النظام."
            : "This location appears on your public contact page when the super admin has enabled the map feature."}
        </p>
      </motion.div>

      <motion.div
        variants={fadeUp}
        className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6 space-y-5"
      >
        <div>
          <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
            {isAr ? "بحث عن عنوان" : "Search address"}
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), runSearch())}
              placeholder={isAr ? "مثال: الرياض، شارع الملك فهد" : "e.g. Riyadh, King Fahd Road"}
              className="h-11"
            />
            <Button type="button" variant="outline" onClick={runSearch} disabled={searching} className="gap-2 shrink-0">
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {isAr ? "بحث" : "Search"}
            </Button>
            <Button type="button" variant="outline" onClick={useMyLocation} className="gap-2 shrink-0">
              <Navigation className="h-4 w-4" />
              {isAr ? "موقعي الحالي" : "Use my location"}
            </Button>
          </div>
          {searchResults.length > 0 && (
            <ul className="mt-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] divide-y max-h-48 overflow-y-auto">
              {searchResults.map((r, i) => (
                <li key={`${r.lat}-${r.lng}-${i}`}>
                  <button
                    type="button"
                    className="w-full text-start px-3 py-2.5 text-sm hover:bg-white transition-colors"
                    onClick={() => pickResult(r)}
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
              {isAr ? "خط العرض (Latitude)" : "Latitude"}
            </label>
            <Input value={lat} onChange={(e) => { setLat(e.target.value); setSaved(false) }} dir="ltr" className="h-11 font-mono" />
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
              {isAr ? "خط الطول (Longitude)" : "Longitude"}
            </label>
            <Input value={lng} onChange={(e) => { setLng(e.target.value); setSaved(false) }} dir="ltr" className="h-11 font-mono" />
          </div>
          <div>
            <label className="text-sm font-medium text-[#0F172A] block mb-1.5">
              {isAr ? "التكبير (1–20)" : "Zoom (1–20)"}
            </label>
            <Input value={zoom} onChange={(e) => { setZoom(e.target.value); setSaved(false) }} dir="ltr" className="h-11 font-mono" type="number" min={1} max={20} />
          </div>
        </div>

        {previewUrl ? (
          <div className="overflow-hidden rounded-xl border">
            <iframe
              title={isAr ? "معاينة الخريطة" : "Map preview"}
              src={previewUrl}
              className="h-[320px] w-full border-0"
              loading="lazy"
            />
          </div>
        ) : (
          <p className="text-sm text-[#94A3B8]">
            {isAr ? "أدخل إحداثيات صالحة لمعاينة الخريطة." : "Enter valid coordinates to preview the map."}
          </p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && !error && (
          <p className="text-sm text-emerald-600">
            {isAr ? "تم الحفظ بنجاح." : "Saved successfully."}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E2E8F0]/60">
          <Button onClick={handleSave} disabled={saving || !hasValidCoords} className="gap-2 rounded-xl">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isAr ? "حفظ الموقع" : "Save location"}
          </Button>
          <Button type="button" variant="outline" onClick={handleClear} disabled={saving} className="gap-2 rounded-xl">
            <Trash2 className="h-4 w-4" />
            {isAr ? "مسح الموقع" : "Clear location"}
          </Button>
          <Button type="button" variant="ghost" asChild>
            <Link href="/contact" target="_blank">
              {isAr ? "معاينة صفحة التواصل" : "Preview contact page"}
            </Link>
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
