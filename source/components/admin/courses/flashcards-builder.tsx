"use client"

import { Plus, Trash2, Layers, Repeat } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import type { FlashcardsContent } from "@/lib/interactive-lesson-types"

function genId() {
  return Math.random().toString(36).slice(2, 10)
}

interface Props {
  value: FlashcardsContent
  onChange: (v: FlashcardsContent) => void
  labels: {
    mode: string
    flip: string
    spaced: string
    shuffle: string
    cards: string
    addCard: string
    front: string
    frontAr: string
    back: string
    backAr: string
    imageUrl: string
  }
}

export default function FlashcardsBuilder({ value, onChange, labels }: Props) {
  const settings = value.settings ?? {}

  const updateCard = (cardId: string, patch: Partial<FlashcardsContent["cards"][0]>) => {
    onChange({
      ...value,
      cards: value.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-2">{labels.mode}</label>
        <div className="flex gap-2">
          {(["flip", "spaced_repetition"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange({ ...value, mode: m })}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-medium ${
                value.mode === m ? "border-violet-500 bg-violet-50" : "border-slate-200"
              }`}
            >
              {m === "flip" ? <Layers className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
              {m === "flip" ? labels.flip : labels.spaced}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={settings.shuffle ?? false}
          onCheckedChange={(shuffle) => onChange({ ...value, settings: { ...settings, shuffle } })}
        />
        {labels.shuffle}
      </label>

      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-800">{labels.cards}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({
              ...value,
              cards: [...value.cards, { id: `card-${genId()}`, front: "", frontAr: "", back: "", backAr: "" }],
            })
          }
          className="gap-1 rounded-lg"
        >
          <Plus className="w-4 h-4" /> {labels.addCard}
        </Button>
      </div>

      <div className="space-y-3 max-h-[400px] overflow-y-auto">
        {value.cards.map((card, idx) => (
          <div key={card.id} className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/50">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={value.cards.length <= 1}
                onClick={() => onChange({ ...value, cards: value.cards.filter((c) => c.id !== card.id) })}
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={labels.front} value={card.front} onChange={(e) => updateCard(card.id, { front: e.target.value })} className="rounded-lg h-9 text-sm" />
              <Input placeholder={labels.frontAr} value={card.frontAr ?? ""} onChange={(e) => updateCard(card.id, { frontAr: e.target.value })} className="rounded-lg h-9 text-sm" dir="rtl" />
              <Textarea placeholder={labels.back} value={card.back} onChange={(e) => updateCard(card.id, { back: e.target.value })} className="rounded-lg min-h-[50px] text-sm" />
              <Textarea placeholder={labels.backAr} value={card.backAr ?? ""} onChange={(e) => updateCard(card.id, { backAr: e.target.value })} className="rounded-lg min-h-[50px] text-sm" dir="rtl" />
            </div>
            <Input placeholder={labels.imageUrl} value={card.imageUrl ?? ""} onChange={(e) => updateCard(card.id, { imageUrl: e.target.value })} className="rounded-lg h-9 text-sm" dir="ltr" />
          </div>
        ))}
      </div>
    </div>
  )
}
