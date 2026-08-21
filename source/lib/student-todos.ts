export type TodoPeriod = "daily" | "weekly" | "monthly"

export type StudentTodo = {
  id: string
  text: string
  done: boolean
  period: TodoPeriod
  createdAt: string
  completedAt?: string | null
  dueDate?: string | null
}

export const TODO_XP_PER_TASK = 15

export type TodoFilter = "all" | "active" | "done"

export const TODO_PERIODS: { key: TodoPeriod; ar: string; en: string }[] = [
  { key: "daily", ar: "يومية", en: "Daily" },
  { key: "weekly", ar: "أسبوعية", en: "Weekly" },
  { key: "monthly", ar: "شهرية", en: "Monthly" },
]

export function normalizeTodoPeriod(value: unknown): TodoPeriod {
  const v = String(value || "DAILY").toUpperCase()
  if (v === "WEEKLY") return "weekly"
  if (v === "MONTHLY") return "monthly"
  return "daily"
}

export function todoPeriodToApi(period: TodoPeriod): "DAILY" | "WEEKLY" | "MONTHLY" {
  if (period === "weekly") return "WEEKLY"
  if (period === "monthly") return "MONTHLY"
  return "DAILY"
}

function storageKey(userId: string) {
  return `lms_todos_${userId}`
}

export function loadStudentTodos(userId: string): StudentTodo[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveStudentTodos(userId: string, todos: StudentTodo[]) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(todos))
  } catch {
    /* ignore quota errors */
  }
}

export function createTodo(text: string, dueDate?: string | null, period: TodoPeriod = "daily"): StudentTodo {
  return {
    id: crypto.randomUUID(),
    text: text.trim(),
    done: false,
    period,
    createdAt: new Date().toISOString(),
    dueDate: dueDate ?? null,
  }
}

export function isTodoOverdue(todo: Pick<StudentTodo, "done" | "dueDate">): boolean {
  if (todo.done || !todo.dueDate) return false
  const d = new Date(todo.dueDate)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return d < now
}

export function isTodoDueToday(todo: Pick<StudentTodo, "done" | "dueDate">): boolean {
  if (todo.done || !todo.dueDate) return false
  return new Date(todo.dueDate).toDateString() === new Date().toDateString()
}

export function formatTodoDueDate(dueDate: string, locale: string): string {
  return new Date(dueDate).toLocaleDateString(locale === "ar" ? "ar-EG" : "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}
