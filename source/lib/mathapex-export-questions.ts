/** Download question rows as UTF-8 CSV (opens in Excel). */

export type QuestionExportRow = {
  question?: string
  questionAr?: string
  type?: string
  category?: string
  difficulty?: string
  correctAnswer?: string
  options?: string
  points?: string | number
}

const HEADERS = ["question", "questionAr", "type", "category", "difficulty", "correctAnswer", "options", "points"] as const

function escapeCsvCell(value: unknown): string {
  const s = value == null ? "" : String(value)
  return `"${s.replace(/"/g, '""')}"`
}

export function downloadQuestionsCsv(filename: string, rows: QuestionExportRow[]) {
  if (typeof window === "undefined") return
  const lines = [
    HEADERS.join(","),
    ...rows.map((row) => HEADERS.map((h) => escapeCsvCell(row[h])).join(",")),
  ]
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename.endsWith(".csv") ? filename : `${filename}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function questionBankItemToExportRow(item: {
  question?: string
  questionAr?: string
  type?: string
  category?: string | null
  difficulty?: string | null
  options?: string
  correctAnswer?: string
  points?: number
}): QuestionExportRow {
  let correctAnswer = item.correctAnswer ?? ""
  if (!correctAnswer && item.options) {
    try {
      const opts = JSON.parse(item.options) as Array<{ id?: string; isCorrect?: boolean }>
      const hit = opts.find((o) => o.isCorrect)
      if (hit?.id) correctAnswer = hit.id
    } catch {
      // ignore
    }
  }
  return {
    question: item.question ?? "",
    questionAr: item.questionAr ?? "",
    type: item.type ?? "",
    category: item.category ?? "",
    difficulty: item.difficulty ?? "",
    correctAnswer,
    options: item.options ?? "",
    points: item.points ?? 1,
  }
}
