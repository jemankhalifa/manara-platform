export type TmceduGradeBand = {
  id: string
  from: number
  to: number
  labelEn: string
  labelAr: string
}

export const TMCEDU_GRADE_BANDS: TmceduGradeBand[] = [
  { id: "1-2", from: 1, to: 2, labelEn: "Grade\n1-2", labelAr: "الصف\n1-2" },
  { id: "3-4", from: 3, to: 4, labelEn: "Grade\n3-4", labelAr: "الصف\n3-4" },
  { id: "5-6", from: 5, to: 6, labelEn: "Grade\n5-6", labelAr: "الصف\n5-6" },
  { id: "7-8", from: 7, to: 8, labelEn: "Grade\n7-8", labelAr: "الصف\n7-8" },
  { id: "9-10", from: 9, to: 10, labelEn: "Grade\n9-10", labelAr: "الصف\n9-10" },
  { id: "11-12", from: 11, to: 12, labelEn: "Grade\n11-12", labelAr: "الصف\n11-12" },
]

export const TMCEDU_DEFAULT_GRADE_BAND = TMCEDU_GRADE_BANDS[TMCEDU_GRADE_BANDS.length - 1]

/** Individual school grades (1–12) for student account forms. */
export const TMCEDU_SCHOOL_GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

export type TmceduSchoolGrade = (typeof TMCEDU_SCHOOL_GRADES)[number]

export function tmceduGradeLabel(grade: number, locale: string): string {
  return locale === "ar" ? `الصف ${grade}` : `Grade ${grade}`
}
