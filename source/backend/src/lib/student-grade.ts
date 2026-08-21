/** Parse school grade from StudentProfile.grade (e.g. "5", "Grade 5", "الصف 7"). */
export function parseStudentGrade(raw: string | null | undefined): number | null {
  if (!raw) return null
  const match = String(raw).match(/\d+/)
  if (!match) return null
  const n = parseInt(match[0], 10)
  if (!Number.isFinite(n) || n < 1 || n > 12) return null
  return n
}

export function normalizeStudentGradeInput(raw: string | null | undefined): string | null {
  const n = parseStudentGrade(raw)
  return n === null ? null : String(n)
}

export function isValidStudentGradeInput(raw: string | null | undefined): boolean {
  return normalizeStudentGradeInput(raw) !== null
}

export function gradeInRange(grade: number | null, from: number, to: number): boolean {
  if (grade === null) return false
  return grade >= from && grade <= to
}
