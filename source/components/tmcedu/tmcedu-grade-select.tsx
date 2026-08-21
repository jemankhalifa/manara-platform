"use client"

import { useI18n } from "@/lib/i18n"
import { TMCEDU_SCHOOL_GRADES, tmceduGradeLabel } from "@/lib/tmcedu-leaderboard"
import { cn } from "@/lib/utils"

type TmceduGradeSelectProps = {
  value: string
  onChange: (value: string) => void
  id?: string
  required?: boolean
  className?: string
  selectClassName?: string
  labelClassName?: string
}

export function TmceduGradeSelect({
  value,
  onChange,
  id = "tmcedu-grade",
  required = true,
  className,
  selectClassName,
  labelClassName,
}: TmceduGradeSelectProps) {
  const { locale } = useI18n()
  const isAr = locale === "ar"

  return (
    <div className={className}>
      <label htmlFor={id} className={cn("mb-1.5 block text-sm font-medium", labelClassName)}>
        {isAr ? "الصف الدراسي" : "School grade"}
        {required ? " *" : ""}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={cn(
          "w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#21aee6] [&>option]:bg-white [&>option]:text-slate-900",
          selectClassName,
        )}
      >
        <option value="">{isAr ? "اختر الصف" : "Select grade"}</option>
        {TMCEDU_SCHOOL_GRADES.map((grade) => (
          <option key={grade} value={String(grade)}>
            {tmceduGradeLabel(grade, locale)}
          </option>
        ))}
      </select>
    </div>
  )
}
