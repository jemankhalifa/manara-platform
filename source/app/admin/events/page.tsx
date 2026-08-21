"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { CalendarDays, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  EventLocationSection,
  EventMediaSection,
  applyPlatformLocationDefaults,
  eventFormFromRecord,
  type EventFormLocation,
  type EventFormMedia,
} from "@/components/events/event-admin-form-sections"
import {
  buildGoogleMapsDirectionsUrl,
  parseContactMapFromSiteContent,
} from "@/lib/tenant-contact-map"
import { stringifyEventGalleryImages } from "@/lib/event-location"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

type EventRow = {
  id: string
  slug: string
  type: string
  title: string
  titleAr?: string | null
  startsAt: string
  price: number
  currency: string
  capacity: number
  bookedCount: number
  status: string
  featured: boolean
}

const emptyCore = () => ({
  type: "EVENT" as "EVENT" | "WORKSHOP",
  title: "",
  titleAr: "",
  description: "",
  descriptionAr: "",
  slug: "",
  startsAt: "",
  endsAt: "",
  capacity: "0",
  price: "0",
  currency: "EGP",
  status: "DRAFT" as "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED",
  featured: false,
})

const emptyMedia = (): EventFormMedia => ({
  imageUrl: "",
  videoUrl: "",
  galleryImages: [],
})

const emptyLocation = (): EventFormLocation => ({
  locationMode: "TEXT",
  location: "",
  locationMapUrl: "",
  meetingUrl: "",
})

export default function AdminEventsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const eventsEnabled = themeCtx?.isFeatureEnabled("events_workshops") ?? false
  const { showToast } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [core, setCore] = useState(emptyCore)
  const [media, setMedia] = useState<EventFormMedia>(emptyMedia)
  const [location, setLocation] = useState<EventFormLocation>(emptyLocation)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const platformAddress = (themeCtx?.config?.address || "").trim()
  const contactMap = parseContactMapFromSiteContent(themeCtx?.config?.siteContent)
  const platformMapUrl = contactMap ? buildGoogleMapsDirectionsUrl(contactMap) : null

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!eventsEnabled) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, eventsEnabled, router])

  const { data: res, loading, refetch } = useApi(() => api.getAdminEvents())

  const rows = useMemo<EventRow[]>(() => {
    const raw = res as { data?: EventRow[] } | EventRow[] | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return (Array.isArray(list) ? list : []).map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      type: String(r.type),
      title: String(r.title),
      titleAr: r.titleAr,
      startsAt: String(r.startsAt),
      price: Number(r.price) || 0,
      currency: String(r.currency || "EGP"),
      capacity: Number(r.capacity) || 0,
      bookedCount: Number(r.bookedCount) || 0,
      status: String(r.status),
      featured: Boolean(r.featured),
    }))
  }, [res])

  const openCreate = () => {
    setEditingId(null)
    setCore(emptyCore())
    setMedia(emptyMedia())
    setLocation(
      platformAddress
        ? applyPlatformLocationDefaults(platformAddress, platformMapUrl)
        : emptyLocation()
    )
    setModalOpen(true)
  }

  const openEdit = (row: EventRow) => {
    setEditingId(row.id)
    const d = (Array.isArray(res) ? res : (res as { data?: unknown[] })?.data)?.find(
      (x: { id?: string }) => x?.id === row.id
    ) as Record<string, unknown> | undefined
    const parsed = eventFormFromRecord(d || {})
    setCore({
      type: (row.type === "WORKSHOP" ? "WORKSHOP" : "EVENT") as "EVENT" | "WORKSHOP",
      title: row.title,
      titleAr: String(d?.titleAr || ""),
      description: String(d?.description || ""),
      descriptionAr: String(d?.descriptionAr || ""),
      slug: row.slug,
      startsAt: row.startsAt ? new Date(row.startsAt).toISOString().slice(0, 16) : "",
      endsAt: d?.endsAt ? new Date(String(d.endsAt)).toISOString().slice(0, 16) : "",
      capacity: String(row.capacity),
      price: String(row.price),
      currency: row.currency,
      status: row.status as "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED",
      featured: row.featured,
    })
    setMedia(parsed.media)
    setLocation(parsed.location)
    setModalOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const body = {
        type: core.type,
        title: core.title,
        titleAr: core.titleAr || null,
        description: core.description || null,
        descriptionAr: core.descriptionAr || null,
        slug: core.slug || undefined,
        imageUrl: media.imageUrl || null,
        videoUrl: media.videoUrl || null,
        galleryImages: stringifyEventGalleryImages(media.galleryImages),
        locationMode: location.locationMode,
        location:
          location.locationMode === "PLATFORM" && !location.location.trim()
            ? platformAddress || null
            : location.location.trim() || null,
        locationMapUrl:
          location.locationMode === "GOOGLE_MAPS" || location.locationMode === "PLATFORM"
            ? location.locationMapUrl.trim() || null
            : null,
        meetingUrl:
          location.locationMode === "ONLINE"
            ? location.meetingUrl.trim() || null
            : location.meetingUrl.trim() || null,
        startsAt: new Date(core.startsAt).toISOString(),
        endsAt: core.endsAt ? new Date(core.endsAt).toISOString() : null,
        capacity: parseInt(core.capacity, 10) || 0,
        price: parseFloat(core.price) || 0,
        currency: core.currency,
        status: core.status,
        featured: core.featured,
      }
      const r = editingId
        ? await api.updateAdminEvent(editingId, body)
        : await api.createAdminEvent(body)
      if (r?.success === false) throw new Error(r?.message)
      showToast(isAr ? "تم الحفظ" : "Saved", "success")
      setModalOpen(false)
      refetch()
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Error", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(isAr ? "حذف هذه الفعالية؟" : "Delete this event?")) return
    const r = await api.deleteAdminEvent(id)
    if (r?.success !== false) {
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    } else {
      showToast(r?.message || "Error", "error")
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <m.div {...fadeUp} className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {isAr ? "الفعاليات والورش" : "Events & Workshops"}
          </h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 me-1" />
          {isAr ? "إضافة" : "Add"}
        </Button>
      </m.div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-[#94A3B8] text-sm">
            {isAr ? "لا توجد فعاليات" : "No events yet"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="text-start p-3 font-semibold">{isAr ? "العنوان" : "Title"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "النوع" : "Type"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الموعد" : "Date"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "السعر" : "Price"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الحجوزات" : "Booked"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-start p-3 font-semibold">{isAr ? "إجراء" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-[#E2E8F0]/60">
                    <td className="p-3 font-medium">{row.title}</td>
                    <td className="p-3">{row.type}</td>
                    <td className="p-3 text-[#64748B]">
                      {new Date(row.startsAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                    </td>
                    <td className="p-3">
                      {row.price <= 0 ? (isAr ? "مجاني" : "Free") : `${row.price} ${row.currency}`}
                    </td>
                    <td className="p-3">
                      {row.bookedCount}
                      {row.capacity > 0 ? ` / ${row.capacity}` : ""}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F1F5F9] text-xs font-semibold">
                        {row.status}
                      </span>
                    </td>
                    <td className="p-3 flex gap-2">
                      <Button variant="outline" size="icon" onClick={() => openEdit(row)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => handleDelete(row.id)}>
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center sticky top-0 bg-white pb-2 z-10">
              <h2 className="text-lg font-bold">
                {editingId
                  ? isAr
                    ? "تعديل فعالية"
                    : "Edit event"
                  : isAr
                    ? "فعالية جديدة"
                    : "New event"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid gap-3 text-sm">
              <select
                value={core.type}
                onChange={(e) =>
                  setCore((f) => ({ ...f, type: e.target.value as "EVENT" | "WORKSHOP" }))
                }
                className="h-10 rounded-lg border px-3"
              >
                <option value="EVENT">Event</option>
                <option value="WORKSHOP">Workshop</option>
              </select>
              <input
                placeholder={isAr ? "العنوان" : "Title"}
                value={core.title}
                onChange={(e) => setCore((f) => ({ ...f, title: e.target.value }))}
                className="h-10 rounded-lg border px-3"
              />
              <input
                placeholder={isAr ? "العنوان (عربي)" : "Title (AR)"}
                value={core.titleAr}
                onChange={(e) => setCore((f) => ({ ...f, titleAr: e.target.value }))}
                className="h-10 rounded-lg border px-3"
              />
              <input
                placeholder="Slug (optional)"
                value={core.slug}
                onChange={(e) => setCore((f) => ({ ...f, slug: e.target.value }))}
                className="h-10 rounded-lg border px-3"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="datetime-local"
                  value={core.startsAt}
                  onChange={(e) => setCore((f) => ({ ...f, startsAt: e.target.value }))}
                  className="h-10 rounded-lg border px-3"
                />
                <input
                  type="datetime-local"
                  value={core.endsAt}
                  onChange={(e) => setCore((f) => ({ ...f, endsAt: e.target.value }))}
                  className="h-10 rounded-lg border px-3"
                />
              </div>

              <EventMediaSection
                locale={locale}
                media={media}
                setMedia={setMedia}
                uploading={uploading}
                setUploading={setUploading}
                showToast={showToast}
              />

              <EventLocationSection
                locale={locale}
                location={location}
                setLocation={setLocation}
                platformAddress={platformAddress}
                platformMapUrl={platformMapUrl}
                showToast={showToast}
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder={isAr ? "السعة (0=غير محدود)" : "Capacity (0=unlimited)"}
                  value={core.capacity}
                  onChange={(e) => setCore((f) => ({ ...f, capacity: e.target.value }))}
                  className="h-10 rounded-lg border px-3"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder={isAr ? "السعر" : "Price"}
                  value={core.price}
                  onChange={(e) => setCore((f) => ({ ...f, price: e.target.value }))}
                  className="h-10 rounded-lg border px-3"
                />
              </div>
              <select
                value={core.status}
                onChange={(e) =>
                  setCore((f) => ({
                    ...f,
                    status: e.target.value as "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED",
                  }))
                }
                className="h-10 rounded-lg border px-3"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={core.featured}
                  onChange={(e) => setCore((f) => ({ ...f, featured: e.target.checked }))}
                />
                {isAr ? "مميز" : "Featured"}
              </label>
              <textarea
                placeholder={isAr ? "الوصف" : "Description"}
                value={core.description}
                onChange={(e) => setCore((f) => ({ ...f, description: e.target.value }))}
                className="min-h-[80px] rounded-lg border px-3 py-2"
              />
            </div>

            <div className="flex gap-2 justify-end sticky bottom-0 bg-white pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || uploading || !core.title || !core.startsAt}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isAr ? (
                  "حفظ"
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
