"use client"

import { Plus, Trash2, GitBranch, ListOrdered } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { InteractiveFlowContent, FlowStep } from "@/lib/interactive-lesson-types"

function genId() {
  return Math.random().toString(36).slice(2, 10)
}

interface Props {
  value: InteractiveFlowContent
  onChange: (v: InteractiveFlowContent) => void
  labels: {
    mode: string
    linear: string
    branching: string
    steps: string
    addStep: string
    stepTitle: string
    stepTitleAr: string
    stepBody: string
    stepBodyAr: string
    mediaUrl: string
    choices: string
    addChoice: string
    choiceLabel: string
    choiceLabelAr: string
    goToStep: string
  }
}

export default function InteractiveFlowBuilder({ value, onChange, labels }: Props) {
  const updateStep = (stepId: string, patch: Partial<FlowStep>) => {
    onChange({
      ...value,
      steps: value.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    })
  }

  const addStep = () => {
    const id = `step-${genId()}`
    onChange({
      ...value,
      steps: [
        ...value.steps,
        { id, title: `Step ${value.steps.length + 1}`, titleAr: `الخطوة ${value.steps.length + 1}`, body: "", bodyAr: "" },
      ],
    })
  }

  const removeStep = (stepId: string) => {
    if (value.steps.length <= 1) return
    onChange({ ...value, steps: value.steps.filter((s) => s.id !== stepId) })
  }

  const addChoice = (stepId: string) => {
    const step = value.steps.find((s) => s.id === stepId)
    if (!step) return
    const other = value.steps.find((s) => s.id !== stepId)
    const choices = [...(step.choices ?? []), { id: genId(), label: "Choice", labelAr: "خيار", nextNodeId: other?.id ?? stepId }]
    updateStep(stepId, { choices })
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-2">{labels.mode}</label>
        <div className="flex gap-2">
          {(["linear", "branching"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange({ ...value, mode: m, startNodeId: m === "branching" ? value.steps[0]?.id : undefined })}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-medium ${
                value.mode === m ? "border-blue-500 bg-blue-50" : "border-slate-200"
              }`}
            >
              {m === "linear" ? <ListOrdered className="w-4 h-4" /> : <GitBranch className="w-4 h-4" />}
              {m === "linear" ? labels.linear : labels.branching}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-800">{labels.steps}</span>
        <Button type="button" variant="outline" size="sm" onClick={addStep} className="gap-1 rounded-lg">
          <Plus className="w-4 h-4" /> {labels.addStep}
        </Button>
      </div>

      <div className="space-y-4">
        {value.steps.map((step, idx) => (
          <div key={step.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">#{idx + 1} ({step.id})</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeStep(step.id)} disabled={value.steps.length <= 1}>
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input placeholder={labels.stepTitle} value={step.title ?? ""} onChange={(e) => updateStep(step.id, { title: e.target.value })} className="rounded-lg" />
              <Input placeholder={labels.stepTitleAr} value={step.titleAr ?? ""} onChange={(e) => updateStep(step.id, { titleAr: e.target.value })} className="rounded-lg" dir="rtl" />
            </div>
            <Textarea placeholder={labels.stepBody} value={step.body ?? ""} onChange={(e) => updateStep(step.id, { body: e.target.value })} className="rounded-lg min-h-[60px]" />
            <Textarea placeholder={labels.stepBodyAr} value={step.bodyAr ?? ""} onChange={(e) => updateStep(step.id, { bodyAr: e.target.value })} className="rounded-lg min-h-[60px]" dir="rtl" />
            <Input placeholder={labels.mediaUrl} value={step.mediaUrl ?? ""} onChange={(e) => updateStep(step.id, { mediaUrl: e.target.value })} className="rounded-lg" dir="ltr" />

            {value.mode === "branching" && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">{labels.choices}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => addChoice(step.id)} className="h-7 text-xs rounded-lg">
                    <Plus className="w-3 h-3 mr-1" /> {labels.addChoice}
                  </Button>
                </div>
                {(step.choices ?? []).map((ch) => (
                  <div key={ch.id} className="flex flex-wrap gap-2 items-center p-2 bg-white rounded-lg border border-slate-100">
                    <Input className="flex-1 min-w-[100px] h-8 text-xs rounded-lg" placeholder={labels.choiceLabel} value={ch.label} onChange={(e) => {
                      const choices = (step.choices ?? []).map((c) => c.id === ch.id ? { ...c, label: e.target.value } : c)
                      updateStep(step.id, { choices })
                    }} />
                    <Input className="flex-1 min-w-[100px] h-8 text-xs rounded-lg" placeholder={labels.choiceLabelAr} value={ch.labelAr ?? ""} onChange={(e) => {
                      const choices = (step.choices ?? []).map((c) => c.id === ch.id ? { ...c, labelAr: e.target.value } : c)
                      updateStep(step.id, { choices })
                    }} dir="rtl" />
                    <select
                      className="h-8 text-xs rounded-lg border border-slate-200 px-2"
                      value={ch.nextNodeId}
                      onChange={(e) => {
                        const choices = (step.choices ?? []).map((c) => c.id === ch.id ? { ...c, nextNodeId: e.target.value } : c)
                        updateStep(step.id, { choices })
                      }}
                    >
                      <option value="">{labels.goToStep}</option>
                      {value.steps.map((s) => (
                        <option key={s.id} value={s.id}>{s.title || s.id}</option>
                      ))}
                    </select>
                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => updateStep(step.id, { choices: (step.choices ?? []).filter((c) => c.id !== ch.id) })}>
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
