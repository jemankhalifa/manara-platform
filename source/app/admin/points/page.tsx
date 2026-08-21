"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Star, Loader2, Search, RefreshCw, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"

type PointsRow = {
  rank: number
  userId: string
  name: string
  email?: string
  avatar?: string | null
  totalPoints: number
}

export default function AdminPointsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [selectedStudent, setSelectedStudent] = useState<PointsRow | null>(null)
  const [points, setPoints] = useState("")
  const [reason, setReason] = useState("")
  const [awarding, setAwarding] = useState(false)
  const { showToast } = useStore()

  const { data: res, loading, refetch } = useApi(
    () => api.getAdminPointsLeaderboard({ search: query || undefined, limit: 200 }),
    { deps: [query] },
  )

  const rows = useMemo<PointsRow[]>(() => {
    const paginated = res as { data?: PointsRow[] } | PointsRow[] | null
    const list = Array.isArray(paginated) ? paginated : paginated?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  const handleSearch = () => setQuery(search.trim())
  const handleAward = async () => {
    if (!selectedStudent) return
    const amount = Number(points)
    if (!Number.isInteger(amount) || amount <= 0 || reason.trim().length < 3) {
      showToast(isAr ? "أدخل نقاطاً صحيحة وسبباً واضحاً" : "Enter valid points and a clear reason", "error")
      return
    }
    setAwarding(true)
    const result = await api.awardStudentPoints(selectedStudent.userId, amount, reason.trim())
    setAwarding(false)
    if (!result.success) {
      showToast(result.message || (isAr ? "تعذر منح النقاط" : "Could not award points"), "error")
      return
    }
    showToast(isAr ? "تم منح النقاط" : "Points awarded", "success")
    setSelectedStudent(null)
    setPoints("")
    setReason("")
    await refetch()
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center">
            <Star className="w-7 h-7 text-amber-500 fill-amber-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{isAr ? "النقاط" : "Points"}</h1>
            <p className="text-sm text-muted-foreground">
              {isAr
                ? "ترتيب الطلاب حسب النقاط المكتسبة من الدروس والامتحانات والواجبات"
                : "Student ranking by points earned from lessons, exams, and assignments"}
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          {isAr ? "تحديث" : "Refresh"}
        </Button>
      </div>

      <div className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder={isAr ? "بحث بالاسم أو البريد..." : "Search by name or email..."}
            className="ps-9"
          />
        </div>
        <Button onClick={handleSearch}>{isAr ? "بحث" : "Search"}</Button>
      </div>

      {selectedStudent && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h2 className="font-semibold">
            {isAr ? "منح نقاط إلى" : "Award points to"} {selectedStudent.name}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
            <Input
              type="number"
              min={1}
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              placeholder={isAr ? "عدد النقاط" : "Points"}
            />
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={isAr ? "سبب منح النقاط" : "Reason shown to the student"}
            />
            <div className="flex gap-2">
              <Button onClick={handleAward} disabled={awarding}>
                {awarding ? <Loader2 className="h-4 w-4 animate-spin" /> : isAr ? "منح" : "Award"}
              </Button>
              <Button variant="outline" onClick={() => setSelectedStudent(null)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-4 text-start font-semibold w-16">#</th>
                <th className="p-4 text-start font-semibold">{isAr ? "الطالب" : "Student"}</th>
                <th className="p-4 text-start font-semibold hidden sm:table-cell">{isAr ? "البريد" : "Email"}</th>
                <th className="p-4 text-start font-semibold">{isAr ? "النقاط" : "Points"}</th>
                <th className="p-4 text-start font-semibold">{isAr ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.userId} className="border-t hover:bg-slate-50/80 transition-colors">
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                        row.rank === 1
                          ? "bg-amber-100 text-amber-700"
                          : row.rank === 2
                            ? "bg-slate-200 text-slate-700"
                            : row.rank === 3
                              ? "bg-orange-100 text-orange-700"
                              : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {row.rank}
                    </span>
                  </td>
                  <td className="p-4">
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => setSelectedStudent(row)}>
                      <Plus className="h-3.5 w-3.5" />
                      {isAr ? "منح" : "Award"}
                    </Button>
                  </td>
                  <td className="p-4">
                    <Link
                      href={`/admin/users/${row.userId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td className="p-4 text-muted-foreground hidden sm:table-cell">{row.email ?? "—"}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber-600">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                      {row.totalPoints}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-muted-foreground">
                    {isAr ? "لا يوجد طلاب أو نقاط بعد" : "No students or points yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
