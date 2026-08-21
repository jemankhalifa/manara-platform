/** Parse Excel (.xlsx) or CSV question sheets for bulk import. */

import * as XLSX from "xlsx"
import {
  downloadQuestionsCsv,
  type QuestionExportRow,
} from "@/lib/mathapex-export-questions"

export type ParsedImportQuestion = {
  question?: string
  questionAr?: string
  type: string
  category?: string
  difficulty?: string
  correctAnswer: string
  options: string
  points: number
  rowNumber: number
}

export const SAMPLE_QUESTION_ROWS: QuestionExportRow[] = [
  {
    question: "What is 2 + 2?",
    questionAr: "كم ناتج ٢ + ٢؟",
    type: "multiple_choice",
    category: "EST2",
    difficulty: "easy",
    correctAnswer: "b",
    options: JSON.stringify([
      { id: "a", text: "3", textAr: "٣", isCorrect: false },
      { id: "b", text: "4", textAr: "٤", isCorrect: true },
      { id: "c", text: "5", textAr: "٥", isCorrect: false },
    ]),
    points: 5,
  },
  {
    question: "The sky is blue.",
    questionAr: "السماء زرقاء.",
    type: "true_false",
    category: "EST2",
    difficulty: "medium",
    correctAnswer: "true",
    options: JSON.stringify([
      { id: "true", text: "True", textAr: "صح", isCorrect: true },
      { id: "false", text: "False", textAr: "خطأ", isCorrect: false },
    ]),
    points: 3,
  },
  {
    question: "Capital of Egypt?",
    questionAr: "عاصمة مصر؟",
    type: "short_answer",
    category: "EST2",
    difficulty: "medium",
    correctAnswer: "ans",
    options: JSON.stringify([
      { id: "ans", text: "Cairo", textAr: "القاهرة", isCorrect: true },
    ]),
    points: 5,
  },
  {
    question: "Name a primary color.",
    questionAr: "اذكر لوناً أساسياً.",
    type: "multiple_short_answer",
    category: "EST2",
    difficulty: "easy",
    correctAnswer: "msa",
    options: JSON.stringify([
      { id: "msa_0", text: "red", textAr: "أحمر", isCorrect: true },
      { id: "msa_1", text: "blue", textAr: "أزرق", isCorrect: true },
      { id: "msa_2", text: "yellow", textAr: "أصفر", isCorrect: true },
    ]),
    points: 5,
  },
]

export function downloadQuestionsImportTemplate(filename = "mathapex-questions-template.csv") {
  downloadQuestionsCsv(filename, SAMPLE_QUESTION_ROWS)
}

function normalizeHeaderKey(key: string): string {
  return key.trim().toLowerCase().replace(/\s+/g, "")
}

function normalizeRecord(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw)) {
    out[normalizeHeaderKey(k)] = String(v ?? "").trim()
  }
  return out
}

function parseCsvText(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let inQuotes = false

  const pushCell = () => {
    row.push(cell)
    cell = ""
  }

  const pushRow = () => {
    if (row.length > 0 || cell) pushCell()
    if (row.some((c) => c.trim())) rows.push(row)
    row = []
  }

  const clean = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    const next = clean[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      pushCell()
    } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
      if (ch === "\r") i++
      pushRow()
    } else if (ch !== "\r") {
      cell += ch
    }
  }
  pushRow()

  if (rows.length < 2) return []
  const headers = rows[0].map((h) => normalizeHeaderKey(h))
  return rows.slice(1).map((cells) => {
    const obj: Record<string, string> = {}
    headers.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? "").trim()
    })
    return obj
  })
}

function normalizeType(raw: string): string {
  const t = raw.trim().toLowerCase().replace(/[\s_-]+/g, "")
  if (!t || t === "mcq" || t === "multiplechoice") return "multiple_choice"
  if (t === "truefalse" || t === "tf") return "true_false"
  if (t === "shortanswer" || t === "text") return "short_answer"
  if (
    t === "multipleshortanswer" ||
    t === "multipleshortanswers" ||
    t === "msa" ||
    t === "multishortanswer"
  ) {
    return "multiple_short_answer"
  }
  return raw.trim().toLowerCase()
}

function rowToPayload(
  row: Record<string, string>,
  rowNumber: number,
  defaultCategory?: string,
): ParsedImportQuestion | { error: string } {
  const question = row.question?.trim()
  const questionAr = row.questionar?.trim()
  if (!question && !questionAr) {
    return { error: `Row ${rowNumber}: question or questionAr required` }
  }

  const type = normalizeType(row.type || "multiple_choice")
  let options = row.options?.trim() || ""
  let correctAnswer = row.correctanswer?.trim() || ""

  if (options) {
    try {
      const parsed = JSON.parse(options) as Array<{ id?: string; isCorrect?: boolean }>
      if (!Array.isArray(parsed)) throw new Error("not array")
      if (correctAnswer) {
        for (const o of parsed) {
          o.isCorrect = String(o.id) === correctAnswer
        }
      } else {
        const hit = parsed.find((o) => o.isCorrect)
        if (hit?.id) correctAnswer = String(hit.id)
      }
      options = JSON.stringify(parsed)
    } catch {
      return { error: `Row ${rowNumber}: invalid options JSON` }
    }
  } else if (type === "true_false") {
    if (!correctAnswer) return { error: `Row ${rowNumber}: correctAnswer required` }
    options = JSON.stringify([
      { id: "true", text: "True", textAr: "صح", isCorrect: correctAnswer === "true" },
      { id: "false", text: "False", textAr: "خطأ", isCorrect: correctAnswer === "false" },
    ])
  } else if (type === "short_answer") {
    const ans = row.answer?.trim() || correctAnswer
    if (!ans) return { error: `Row ${rowNumber}: answer required for short_answer` }
    correctAnswer = "ans"
    options = JSON.stringify([
      { id: "ans", text: ans, textAr: ans, isCorrect: true },
    ])
  } else if (type === "multiple_short_answer") {
    const rawAnswers = row.answer?.trim() || correctAnswer
    if (!rawAnswers) return { error: `Row ${rowNumber}: answer required for multiple_short_answer` }
    const answers = rawAnswers
      .split(/[|;]/)
      .map((a) => a.trim())
      .filter(Boolean)
    if (!answers.length) return { error: `Row ${rowNumber}: answer required for multiple_short_answer` }
    correctAnswer = "msa"
    options = JSON.stringify(
      answers.map((text, i) => ({
        id: `msa_${i}`,
        text,
        textAr: text,
        textEn: text,
        isCorrect: true,
      })),
    )
  } else {
    return { error: `Row ${rowNumber}: options column required` }
  }

  if (!correctAnswer) return { error: `Row ${rowNumber}: correctAnswer required` }

  return {
    question: question || questionAr,
    questionAr: questionAr || undefined,
    type,
    category: row.category?.trim() || defaultCategory || undefined,
    difficulty: row.difficulty?.trim() || "medium",
    correctAnswer,
    options,
    points: Math.max(1, Number(row.points) || 1),
    rowNumber,
  }
}

export async function parseQuestionsFile(
  file: File,
  defaultCategory?: string,
): Promise<{ rows: ParsedImportQuestion[]; errors: string[] }> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  let records: Record<string, string>[] = []

  if (ext === "csv" || ext === "txt") {
    records = parseCsvText(await file.text())
  } else if (ext === "xlsx" || ext === "xls") {
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    if (!sheet) return { rows: [], errors: ["Excel file has no sheets"] }
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" })
    records = json.map(normalizeRecord)
  } else {
    return { rows: [], errors: ["Use .csv or .xlsx file"] }
  }

  if (records.length === 0) {
    return { rows: [], errors: ["No question rows found in file"] }
  }

  const rows: ParsedImportQuestion[] = []
  const errors: string[] = []
  records.forEach((record, idx) => {
    const rowNumber = idx + 2
    const result = rowToPayload(record, rowNumber, defaultCategory)
    if ("error" in result) errors.push(result.error)
    else rows.push(result)
  })

  return { rows, errors }
}
