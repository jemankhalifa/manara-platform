"use client"

import Image from "next/image"
import { Loader2, MapPin, Trash2, Upload, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  type EventLocationMode,
  isGoogleMapsUrl,
  normalizeGoogleMapsUrl,
  parseEventGalleryImages,
} from "@/lib/event-location"
import { toSameOriginUploadSrc } from "@/lib/utils"
import api from "@/lib/api"

export type EventFormMedia = {
  imageUrl: string
  videoUrl: string
  galleryImages: string[]
}

export type EventFormLocation = {
  locationMode: EventLocationMode
  location: string
  locationMapUrl: string
  meetingUrl: string
}

type Props = {
  locale: string
  media: EventFormMedia
  setMedia: React.Dispatch<React.SetStateAction<EventFormMedia>>
  location: EventFormLocation
  setLocation: React.Dispatch<React.SetStateAction<EventFormLocation>>
  platformAddress?: string
  platformMapUrl?: string | null
  uploading?: boolean
  setUploading?: (v: boolean) => void
  showToast: (msg: string, type?: "success" | "error" | "warning") => void
}

async function uploadFile(
  file: File,
  isAr: boolean,
  showToast: Props["showToast"]
): Promise<string | null> {
  const isImage = file.type.startsWith("image/")
  const isVideo = file.type.startsWith("video/")
  if (!isImage && !isVideo) {
    showToast(isAr ? "نوع الملف غير مدعوم" : "File type not supported", "error")
    return null
  }
  const fd = new FormData()
  fd.append("file", file)
  const res = await api.uploadAdminFile(fd)
  const url = (res as { data?: { url?: string } })?.data?.url
  if ((res as { success?: boolean })?.success && url) return url
  showToast((res as { message?: string })?.message || (isAr ? "فشل الرفع" : "Upload failed"), "error")
  return null
}

export function EventMediaSection({
  locale,
  media,
  setMedia,
  uploading,
  setUploading,
  showToast,
}: Pick<Props, "locale" | "media" | "setMedia" | "uploading" | "setUploading" | "showToast">) {
  const isAr = locale === "ar"

  const handleUpload = async (file: File, kind: "cover" | "video" | "gallery") => {
    setUploading?.(true)
    try {
      const url = await uploadFile(file, isAr, showToast)
      if (!url) return
      if (kind === "cover") setMedia((m) => ({ ...m, imageUrl: url }))
      else if (kind === "video") setMedia((m) => ({ ...m, videoUrl: url }))
      else setMedia((m) => ({ ...m, galleryImages: [...m.galleryImages, url] }))
      showToast(isAr ? "تم الرفع" : "Uploaded", "success")
    } finally {
      setUploading?.(false)
    }
  }

  const coverSrc = media.imageUrl ? toSameOriginUploadSrc(media.imageUrl) || media.imageUrl : ""

  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] p-4 bg-[#F8FAFC]">
      <p className="font-semibold text-[#0F172A]">{isAr ? "الصور والفيديو" : "Images & video"}</p>

      <div>
        <p className="text-xs text-[#64748B] mb-2">{isAr ? "صورة الغلاف" : "Cover image"}</p>
        {coverSrc && (
          <div className="relative w-full aspect-video max-h-40 rounded-lg overflow-hidden mb-2 bg-white">
            <Image src={coverSrc} alt="" fill className="object-cover" unoptimized />
          </div>
        )}
        <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-medium hover:bg-[#F8FAFC]">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleUpload(f, "cover")
              e.target.value = ""
            }}
          />
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {isAr ? "رفع صورة" : "Upload image"}
        </label>
      </div>

      <div>
        <p className="text-xs text-[#64748B] mb-2">{isAr ? "فيديو (اختياري)" : "Video (optional)"}</p>
        {media.videoUrl && (
          <p className="text-xs text-emerald-700 mb-2 truncate">{media.videoUrl}</p>
        )}
        <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-medium hover:bg-[#F8FAFC]">
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleUpload(f, "video")
              e.target.value = ""
            }}
          />
          <Video className="w-4 h-4" />
          {isAr ? "رفع فيديو" : "Upload video"}
        </label>
        {media.videoUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ms-2 text-red-600"
            onClick={() => setMedia((m) => ({ ...m, videoUrl: "" }))}
          >
            {isAr ? "إزالة" : "Remove"}
          </Button>
        )}
      </div>

      <div>
        <p className="text-xs text-[#64748B] mb-2">{isAr ? "معرض صور إضافية" : "Additional gallery images"}</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {media.galleryImages.map((url, i) => {
            const src = toSameOriginUploadSrc(url) || url
            return (
              <div key={`${url}-${i}`} className="relative w-20 h-20 rounded-lg overflow-hidden border">
                <Image src={src} alt="" fill className="object-cover" unoptimized />
                <button
                  type="button"
                  className="absolute top-0 end-0 p-1 bg-black/50 text-white rounded-bl"
                  onClick={() =>
                    setMedia((m) => ({
                      ...m,
                      galleryImages: m.galleryImages.filter((_, j) => j !== i),
                    }))
                  }
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )
          })}
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-medium hover:bg-[#F8FAFC]">
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const files = Array.from(e.target.files || [])
              files.forEach((f) => void handleUpload(f, "gallery"))
              e.target.value = ""
            }}
          />
          <Upload className="w-4 h-4" />
          {isAr ? "إضافة صور" : "Add images"}
        </label>
      </div>
    </div>
  )
}

export function EventLocationSection({
  locale,
  location,
  setLocation,
  platformAddress,
  platformMapUrl,
}: Pick<Props, "locale" | "location" | "setLocation" | "platformAddress" | "platformMapUrl">) {
  const isAr = locale === "ar"
  const modes: { id: EventLocationMode; label: string }[] = [
    { id: "PLATFORM", label: isAr ? "موقع المنصة" : "Platform location" },
    { id: "GOOGLE_MAPS", label: isAr ? "رابط خرائط جوجل" : "Google Maps link" },
    { id: "ONLINE", label: isAr ? "أونلاين" : "Online" },
    { id: "TEXT", label: isAr ? "نص مخصص" : "Custom text" },
  ]

  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] p-4 bg-[#F8FAFC]">
      <p className="font-semibold text-[#0F172A] flex items-center gap-2">
        <MapPin className="w-4 h-4" />
        {isAr ? "الموقع" : "Location"}
      </p>

      <div className="grid grid-cols-2 gap-2">
        {modes.map((m) => (
          <label
            key={m.id}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm ${
              location.locationMode === m.id
                ? "border-[#EB2D3C] bg-red-50"
                : "border-[#E2E8F0] bg-white"
            }`}
          >
            <input
              type="radio"
              name="locationMode"
              checked={location.locationMode === m.id}
              onChange={() => {
                setLocation((loc) => {
                  const next = { ...loc, locationMode: m.id }
                  if (m.id === "PLATFORM" && platformAddress) {
                    next.location = platformAddress
                    next.locationMapUrl = platformMapUrl || loc.locationMapUrl
                  }
                  if (m.id === "ONLINE") {
                    next.location = isAr ? "أونلاين" : "Online"
                  }
                  return next
                })
              }}
            />
            {m.label}
          </label>
        ))}
      </div>

      {location.locationMode === "PLATFORM" && (
        <div className="text-sm text-[#64748B] space-y-1">
          <p>{isAr ? "سيُعرض عنوان المنصة للزوار:" : "Visitors will see the platform address:"}</p>
          <p className="font-medium text-[#0F172A]">
            {platformAddress || (isAr ? "لم يُضبط عنوان في إعدادات المنصة" : "No platform address configured")}
          </p>
          {platformMapUrl && (
            <a
              href={platformMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#EB2D3C] text-xs underline"
            >
              {isAr ? "معاينة على الخريطة" : "Preview on map"}
            </a>
          )}
          <input
            placeholder={isAr ? "تسمية اختيارية (مثال: الفرع الرئيسي)" : "Optional label (e.g. Main branch)"}
            value={location.location}
            onChange={(e) => setLocation((l) => ({ ...l, location: e.target.value }))}
            className="w-full h-10 rounded-lg border px-3 mt-2"
          />
        </div>
      )}

      {location.locationMode === "GOOGLE_MAPS" && (
        <div className="space-y-2">
          <input
            placeholder={
              isAr
                ? "الصق رابط Google Maps (مشاركة أو اتجاهات)"
                : "Paste Google Maps link (share or directions)"
            }
            value={location.locationMapUrl}
            onChange={(e) =>
              setLocation((l) => ({
                ...l,
                locationMapUrl: normalizeGoogleMapsUrl(e.target.value),
              }))
            }
            className="w-full h-10 rounded-lg border px-3"
          />
          {location.locationMapUrl && !isGoogleMapsUrl(location.locationMapUrl) && (
            <p className="text-xs text-amber-600">
              {isAr ? "يُفضّل رابط maps.google.com أو maps.app.goo.gl" : "Prefer a maps.google.com or maps.app.goo.gl URL"}
            </p>
          )}
          <input
            placeholder={isAr ? "اسم المكان للعرض" : "Place name for display"}
            value={location.location}
            onChange={(e) => setLocation((l) => ({ ...l, location: e.target.value }))}
            className="w-full h-10 rounded-lg border px-3"
          />
        </div>
      )}

      {location.locationMode === "ONLINE" && (
        <input
          placeholder={isAr ? "رابط الاجتماع (Zoom, Meet…)" : "Meeting link (Zoom, Meet…)"}
          value={location.meetingUrl}
          onChange={(e) => setLocation((l) => ({ ...l, meetingUrl: e.target.value }))}
          className="w-full h-10 rounded-lg border px-3"
        />
      )}

      {location.locationMode === "TEXT" && (
        <input
          placeholder={isAr ? "وصف الموقع" : "Location description"}
          value={location.location}
          onChange={(e) => setLocation((l) => ({ ...l, location: e.target.value }))}
          className="w-full h-10 rounded-lg border px-3"
        />
      )}
    </div>
  )
}

export function eventFormFromRecord(
  d: Record<string, unknown>
): { media: EventFormMedia; location: EventFormLocation } {
  const galleryRaw = d.galleryImages
  const gallery =
    typeof galleryRaw === "string"
      ? parseEventGalleryImages(galleryRaw)
      : Array.isArray(galleryRaw)
        ? (galleryRaw as string[])
        : []

  const mode = String(d.locationMode || "TEXT").toUpperCase() as EventLocationMode

  return {
    media: {
      imageUrl: String(d.imageUrl || ""),
      videoUrl: String(d.videoUrl || ""),
      galleryImages: gallery,
    },
    location: {
      locationMode: ["PLATFORM", "GOOGLE_MAPS", "ONLINE", "TEXT"].includes(mode) ? mode : "TEXT",
      location: String(d.location || ""),
      locationMapUrl: String(d.locationMapUrl || ""),
      meetingUrl: String(d.meetingUrl || ""),
    },
  }
}

export function applyPlatformLocationDefaults(
  platformAddress: string,
  platformMapUrl: string | null
): EventFormLocation {
  return {
    locationMode: "PLATFORM",
    location: platformAddress,
    locationMapUrl: platformMapUrl || "",
    meetingUrl: "",
  }
}
