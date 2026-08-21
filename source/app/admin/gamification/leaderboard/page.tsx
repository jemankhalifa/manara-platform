"use client"

import { useMemo, useState } from "react"
import { BarChart3, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useGamificationAdminGuard } from "@/components/gamification/use-gamification-guard"

type LeaderboardRow = {
  rank: number
  userId: string
  name: string
  avatar?: string | null
  totalXp: number
  level: number
}

export default function AdminGamificationLeaderboardPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { enabled, loading: guardLoading } = useGamificationAdminGuard()
  const [period, setPeriod] = useState<"all" | "week" | "month">("all")

  const { data: res, loading, refetch } = useApi(
    () => (enabled ? api.getAdminGamificationLeaderboard({ period, limit: 50 }) : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled, period] },
  )

  const rows = useMemo<LeaderboardRow[]>(() => {
    const raw = res as LeaderboardRow[] | { data?: LeaderboardRow[] } | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  if (guardLoading || !enabled) {
    return <div className="flex justify-center min-h-[40vh] items-center"><Loader2 className="w-8 h-8 animate-spin" /></div>
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold">{isAr ? "لوحة المتصدرين" : "Leaderboard"}</h1>
        </div>
        <div className="flex gap-2">
          {(["all", "week", "month"] as const).map((p) => (
            <Button key={p} size="sm" variant={period === p ? "default" : "outline"} onClick={() => setPeriod(p)}>
              {p === "all" ? (isAr ? "الكل" : "All") : p === "week" ? (isAr ? "أسبوع" : "Week") : (isAr ? "شهر" : "Month")}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => refetch()}>{isAr ? "تحديث" : "Refresh"}</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3 text-start">#</th>
                <th className="p-3 text-start">{isAr ? "الطالب" : "Student"}</th>
                <th className="p-3 text-start">XP</th>
                <th className="p-3 text-start">{isAr ? "المستوى" : "Level"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.userId} className="border-t">
                  <td className="p-3 font-bold">{row.rank}</td>
                  <td className="p-3 break-words max-w-xs">{row.name}</td>
                  <td className="p-3">{row.totalXp}</td>
                  <td className="p-3">{row.level}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">{isAr ? "لا بيانات" : "No data yet"}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
