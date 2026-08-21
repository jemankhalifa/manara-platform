"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ListTodo, Plus, ArrowLeft, ArrowRight, CalendarClock, AlertCircle } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useStudentTodos } from "@/hooks/use-student-todos"
import { formatTodoDueDate, isTodoDueToday, isTodoOverdue, TODO_PERIODS, type TodoPeriod } from "@/lib/student-todos"

export function TodoWidget() {
  const { locale, dir } = useI18n()
  const { user } = useStore()
  const { todos, ready, periodCounts, toggleTodo } = useStudentTodos(user?.id)
  const [period, setPeriod] = useState<TodoPeriod>("daily")
  const isRTL = dir === "rtl"
  const isAr = locale === "ar"

  if (!ready) return null

  const preview = todos.filter((t) => !t.done && t.period === period).slice(0, 3)

  return (
    <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
            <ListTodo className="h-3.5 w-3.5 text-primary" />
          </div>
          <h4 className="text-sm font-bold text-[#0F172A]">
            {isAr ? "قائمة المهام" : "To-Do List"}
          </h4>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
          {periodCounts.daily.active + periodCounts.weekly.active + periodCounts.monthly.active}
        </span>
      </div>

      <div className="mb-3 flex gap-1 rounded-xl bg-[#F8FAFC] p-1">
        {TODO_PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPeriod(p.key)}
            className={`flex-1 rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
              period === p.key
                ? "bg-white text-primary shadow-sm"
                : "text-[#94A3B8] hover:text-[#64748B]"
            }`}
          >
            {isAr ? p.ar : p.en}
            {periodCounts[p.key].active > 0 && (
              <span className="ms-1 opacity-70">({periodCounts[p.key].active})</span>
            )}
          </button>
        ))}
      </div>

      {preview.length === 0 ? (
        <p className="mb-3 text-xs text-[#94A3B8]">
          {isAr ? "لا توجد مهام في هذه الفئة" : "No tasks in this category"}
        </p>
      ) : (
        <div className="mb-3 space-y-2">
          {preview.map((todo) => {
            const overdue = isTodoOverdue(todo)
            const dueToday = isTodoDueToday(todo)
            return (
            <button
              key={todo.id}
              onClick={() => toggleTodo(todo.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-start transition-colors hover:border-primary/20 hover:bg-[#F8FAFC] ${
                overdue ? "border-red-200 bg-red-50/50" : "border-[#E2E8F0]/60"
              }`}
            >
              <div className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                overdue ? "border-red-400" : "border-[#CBD5E1]"
              }`} />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-[#0F172A]">
                  {todo.text}
                </span>
                {todo.dueDate && (
                  <span
                    className={`inline-flex items-center gap-1 mt-0.5 text-[10px] font-semibold ${
                      overdue ? "text-red-500" : dueToday ? "text-amber-600" : "text-[#94A3B8]"
                    }`}
                  >
                    {overdue ? (
                      <AlertCircle className="h-3 w-3" />
                    ) : (
                      <CalendarClock className="h-3 w-3" />
                    )}
                    {overdue
                      ? isAr
                        ? "متأخرة"
                        : "Overdue"
                      : dueToday
                        ? isAr
                          ? "اليوم"
                          : "Today"
                        : formatTodoDueDate(todo.dueDate, locale)}
                  </span>
                )}
              </div>
            </button>
          )})}
        </div>
      )}

      <Link href={`/dashboard/todo?period=${period}`}>
        <motion.div
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary/10"
        >
          <Plus className="h-3.5 w-3.5" />
          {isAr ? "إدارة المهام" : "Manage Tasks"}
          {isRTL ? (
            <ArrowLeft className="h-3.5 w-3.5" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
        </motion.div>
      </Link>
    </div>
  )
}
