"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { Plus, Trash2, Upload, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { api } from "@/hooks/use-api"
import type { InteractiveImageContent, ImageHotspot } from "@/lib/interactive-lesson-types"

function getFullUrl(path: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") || ""
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`
}

function genId() {
  return Math.random().toString(36).slice(2, 10)
}

interface Props {
  value: InteractiveImageContent
  onChange: (v: InteractiveImageContent) => void
  labels: {
    image: string
    upload: string
    clickToAdd: string
    hotspots: string
    title: string
    titleAr: string
    content: string
    contentAr: string
    required: string
    remove: string
  }
}

export default function InteractiveImageBuilder({ value, onChange, labels }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [uploading, setUploading] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = value.hotspots.find((h) => h.id === selectedId)

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!value.imageUrl || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    const id = `hs-${genId()}`
    const hotspot: ImageHotspot = {
      id,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      title: "Hotspot",
      titleAr: "نقطة",
      content: "",
      contentAr: "",
      required: true,
    }
    onChange({ ...value, hotspots: [...value.hotspots, hotspot] })
    setSelectedId(id)
  }

  const updateHotspot = (id: string, patch: Partial<ImageHotspot>) => {
    onChange({
      ...value,
      hotspots: value.hotspots.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    })
  }

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const data = res.data as { url?: string; path?: string } | undefined
      const url = data?.url ?? data?.path
      if (url) onChange({ ...value, imageUrl: url })
    } finally {
      setUploading(false)
    }
  }

  const imgSrc = value.imageUrl ? getFullUrl(value.imageUrl) : ""

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder="https://... or /uploads/..."
          value={value.imageUrl}
          onChange={(e) => onChange({ ...value, imageUrl: e.target.value })}
          className="rounded-xl flex-1"
          dir="ltr"
        />
        <label className="cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleUpload(f)
              e.target.value = ""
            }}
          />
          <Button type="button" variant="outline" className="rounded-xl gap-1" asChild>
            <span>{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{labels.upload}</span>
          </Button>
        </label>
      </div>

      {imgSrc ? (
        <div
          ref={containerRef}
          className="relative w-full aspect-video max-h-[320px] rounded-xl border-2 border-dashed border-slate-300 overflow-hidden cursor-crosshair bg-slate-100"
          onClick={handleImageClick}
        >
          <Image src={imgSrc} alt="" fill className="object-contain pointer-events-none" unoptimized />
          {value.hotspots.map((h) => (
            <button
              key={h.id}
              type="button"
              className={`absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-md text-[10px] font-bold ${
                selectedId === h.id ? "bg-blue-600 text-white scale-110" : "bg-amber-500 text-white"
              }`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedId(h.id)
              }}
            >
              !
            </button>
          ))}
          <p className="absolute bottom-2 left-2 right-2 text-center text-xs text-white bg-black/50 rounded py-1">{labels.clickToAdd}</p>
        </div>
      ) : (
        <p className="text-sm text-slate-500">{labels.image}</p>
      )}

      {selected && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input value={selected.title} onChange={(e) => updateHotspot(selected.id, { title: e.target.value })} placeholder={labels.title} className="rounded-lg h-9" />
            <Input value={selected.titleAr ?? ""} onChange={(e) => updateHotspot(selected.id, { titleAr: e.target.value })} placeholder={labels.titleAr} className="rounded-lg h-9" dir="rtl" />
          </div>
          <Textarea value={selected.content} onChange={(e) => updateHotspot(selected.id, { content: e.target.value })} placeholder={labels.content} className="rounded-lg min-h-[60px]" />
          <Textarea value={selected.contentAr ?? ""} onChange={(e) => updateHotspot(selected.id, { contentAr: e.target.value })} placeholder={labels.contentAr} className="rounded-lg min-h-[60px]" dir="rtl" />
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={selected.required !== false} onCheckedChange={(required) => updateHotspot(selected.id, { required })} />
            {labels.required}
          </label>
          <Button type="button" variant="destructive" size="sm" className="rounded-lg" onClick={() => {
            onChange({ ...value, hotspots: value.hotspots.filter((h) => h.id !== selected.id) })
            setSelectedId(null)
          }}>
            <Trash2 className="w-4 h-4 mr-1" /> {labels.remove}
          </Button>
        </div>
      )}

      {value.hotspots.length > 0 && !selected && (
        <p className="text-xs text-slate-500">{value.hotspots.length} {labels.hotspots}</p>
      )}
    </div>
  )
}
