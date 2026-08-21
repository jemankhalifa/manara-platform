"use client"

import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CourseFieldControlKey } from "@/lib/tenant-theme"
import type { CourseLevelOption } from "@/lib/tenant-theme"

export type CourseExtraFormState = {
  level: string
  minAge: string
  maxAge: string
  ageLabel: string
  courseDetails: string
  courseDetailsAr: string
  learningOutcomes: string[]
  learningOutcomesAr: string[]
  duration: string
}

export const defaultCourseExtraFormState: CourseExtraFormState = {
  level: "beginner",
  minAge: "",
  maxAge: "",
  ageLabel: "",
  courseDetails: "",
  courseDetailsAr: "",
  learningOutcomes: [""],
  learningOutcomesAr: [""],
  duration: "",
}

type Props = {
  form: CourseExtraFormState
  updateForm: (patch: Partial<CourseExtraFormState>) => void
  isAr: boolean
  isEnabled: (key: CourseFieldControlKey) => boolean
  t: (key: string) => string
  levels?: CourseLevelOption[]
}

function OutcomesList({
  label,
  items,
  onChange,
  isAr,
}: {
  label: string
  items: string[]
  onChange: (next: string[]) => void
  isAr: boolean
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-800 block mb-2">{label}</label>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              value={item}
              onChange={(e) => {
                const next = [...items]
                next[idx] = e.target.value
                onChange(next)
              }}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder={isAr ? "نقطة..." : "Outcome..."}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 rounded-xl"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              disabled={items.length <= 1}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl gap-1"
          onClick={() => onChange([...items, ""])}
        >
          <Plus className="w-4 h-4" />
          {isAr ? "إضافة" : "Add"}
        </Button>
      </div>
    </div>
  )
}

export function CourseExtraFields({ form, updateForm, isAr, isEnabled, t, levels = [] }: Props) {
  const levelOptions =
    levels.length > 0
      ? levels.map((level) => ({
          value: level.slug,
          label: isAr && level.nameAr?.trim() ? level.nameAr.trim() : level.name,
        }))
      : [
          { value: "beginner", label: t("courseForm.levelBeginner") },
          { value: "intermediate", label: t("courseForm.levelIntermediate") },
          { value: "advanced", label: t("courseForm.levelAdvanced") },
        ]

  return (
    <>
      {isEnabled("level") && (
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseForm.level")}</label>
          {levelOptions.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isAr ? (
                <>
                  لا توجد مستويات.{" "}
                  <a href="/admin/course-levels" className="text-blue-600 underline">
                    إضافة مستويات
                  </a>
                </>
              ) : (
                <>
                  No levels defined.{" "}
                  <a href="/admin/course-levels" className="text-blue-600 underline">
                    Manage levels
                  </a>
                </>
              )}
            </p>
          ) : (
            <div className={`grid grid-cols-1 gap-2 ${levelOptions.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {levelOptions.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => updateForm({ level: level.value })}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                    form.level === level.value
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {level.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isEnabled("age") && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              {isAr ? "الحد الأدنى للعمر" : "Min age"}
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={form.minAge}
              onChange={(e) => updateForm({ minAge: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              {isAr ? "الحد الأقصى للعمر" : "Max age"}
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={form.maxAge}
              onChange={(e) => updateForm({ maxAge: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              {isAr ? "تسمية العمر (اختياري)" : "Age label (optional)"}
            </label>
            <input
              value={form.ageLabel}
              onChange={(e) => updateForm({ ageLabel: e.target.value })}
              placeholder={isAr ? "مثال: 6–12 سنة" : "e.g. Ages 6–12"}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {isEnabled("duration") && (
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-2">
            {isAr ? "مدة الدورة (بالدقائق)" : "Course duration (minutes)"}
          </label>
          <input
            type="number"
            min={0}
            value={form.duration}
            onChange={(e) => updateForm({ duration: e.target.value })}
            className="w-full max-w-xs rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
      )}

      {isEnabled("details") && (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              {isAr ? "تفاصيل الدورة (EN)" : "Course details (EN)"}
            </label>
            <textarea
              rows={4}
              value={form.courseDetails}
              onChange={(e) => updateForm({ courseDetails: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              {isAr ? "تفاصيل الدورة (AR)" : "Course details (AR)"}
            </label>
            <textarea
              rows={4}
              dir="rtl"
              value={form.courseDetailsAr}
              onChange={(e) => updateForm({ courseDetailsAr: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {isEnabled("learning_outcomes") && (
        <div className="space-y-4">
          <OutcomesList
            label={isAr ? "مخرجات التعلم (EN)" : "Learning outcomes (EN)"}
            items={form.learningOutcomes}
            onChange={(learningOutcomes) => updateForm({ learningOutcomes })}
            isAr={isAr}
          />
          <OutcomesList
            label={isAr ? "مخرجات التعلم (AR)" : "Learning outcomes (AR)"}
            items={form.learningOutcomesAr}
            onChange={(learningOutcomesAr) => updateForm({ learningOutcomesAr })}
            isAr={isAr}
          />
        </div>
      )}
    </>
  )
}

export function buildCourseExtraPayload(
  form: CourseExtraFormState,
  isEnabled: (key: CourseFieldControlKey) => boolean
): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (isEnabled("level") && form.level) body.level = form.level
  if (isEnabled("age")) {
    if (form.minAge.trim()) body.minAge = Number(form.minAge)
    if (form.maxAge.trim()) body.maxAge = Number(form.maxAge)
    if (form.ageLabel.trim()) body.ageLabel = form.ageLabel.trim()
  }
  if (isEnabled("duration") && form.duration.trim()) {
    body.duration = Number(form.duration)
  }
  if (isEnabled("details")) {
    if (form.courseDetails.trim()) body.courseDetails = form.courseDetails.trim()
    if (form.courseDetailsAr.trim()) body.courseDetailsAr = form.courseDetailsAr.trim()
  }
  if (isEnabled("learning_outcomes")) {
    const en = form.learningOutcomes.map((x) => x.trim()).filter(Boolean)
    const ar = form.learningOutcomesAr.map((x) => x.trim()).filter(Boolean)
    if (en.length) body.learningOutcomes = en
    if (ar.length) body.learningOutcomesAr = ar
  }
  return body
}

export function courseToExtraFormState(course: Record<string, unknown>): CourseExtraFormState {
  const parseOutcomes = (raw: unknown): string[] => {
    if (Array.isArray(raw)) return raw.map(String).filter(Boolean)
    if (typeof raw === "string" && raw.trim()) {
      try {
        const p = JSON.parse(raw)
        if (Array.isArray(p)) return p.map(String).filter(Boolean)
      } catch {
        return raw.split("\n").map((x) => x.trim()).filter(Boolean)
      }
    }
    return [""]
  }
  const en =
    parseOutcomes(course.learningOutcomesList ?? course.learningOutcomes).length > 0
      ? parseOutcomes(course.learningOutcomesList ?? course.learningOutcomes)
      : [""]
  const ar =
    parseOutcomes(course.learningOutcomesListAr ?? course.learningOutcomesAr).length > 0
      ? parseOutcomes(course.learningOutcomesListAr ?? course.learningOutcomesAr)
      : [""]
  return {
    level: String(course.level ?? "beginner"),
    minAge: course.minAge != null ? String(course.minAge) : "",
    maxAge: course.maxAge != null ? String(course.maxAge) : "",
    ageLabel: String(course.ageLabel ?? ""),
    courseDetails: String(course.courseDetails ?? ""),
    courseDetailsAr: String(course.courseDetailsAr ?? ""),
    learningOutcomes: en,
    learningOutcomesAr: ar,
    duration: course.duration != null ? String(course.duration) : "",
  }
}
