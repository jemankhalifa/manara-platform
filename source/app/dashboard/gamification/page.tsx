"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Award,
  Flame,
  Gift,
  Loader2,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

type Tab = "overview" | "achievements" | "leaderboard" | "challenges" | "rewards"

export default function DashboardGamificationPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const searchParams = useSearchParams()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("gamification") ?? false
  const mathapexSuiteEnabled =
    themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false
  const { showToast } = useStore()
  const requestedTab = searchParams?.get("tab")
  const initialTab: Tab =
    requestedTab === "achievements" ||
    requestedTab === "leaderboard" ||
    requestedTab === "challenges" ||
    requestedTab === "rewards" ||
    requestedTab === "overview"
      ? requestedTab
      : "overview"
  const [tab, setTab] = useState<Tab>(initialTab)
  const [period, setPeriod] = useState<"all" | "week" | "month">("all")
  const [courseId, setCourseId] = useState<string>("")

  useEffect(() => {
    if (
      requestedTab === "achievements" ||
      requestedTab === "leaderboard" ||
      requestedTab === "challenges" ||
      requestedTab === "rewards" ||
      requestedTab === "overview"
    ) {
      setTab(requestedTab)
    }
  }, [requestedTab])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/dashboard")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  const { data: profileRes, loading: profileLoading, refetch: refetchProfile } = useApi(
    () => (enabled ? api.getGamificationProfile() : Promise.resolve({ success: true, data: null })),
    { deps: [enabled] },
  )
  const { data: badgesRes, loading: badgesLoading } = useApi(
    () => (enabled ? api.getGamificationBadges() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )
  const { data: enrolledRes } = useApi(
    () =>
      enabled && mathapexSuiteEnabled
        ? api.getEnrolledCourses()
        : Promise.resolve({ success: true, data: [] }),
    { deps: [enabled, mathapexSuiteEnabled] },
  )
  const enrolledCourses = useMemo(() => {
    const raw = enrolledRes as
      | Array<{ courseId?: string; course?: { id?: string; title?: string; titleAr?: string } }>
      | { data?: unknown[] }
      | null
    const list = Array.isArray(raw) ? raw : (raw as { data?: unknown[] })?.data ?? []
    return (list as Array<{ courseId?: string; course?: { id?: string; title?: string; titleAr?: string } }>)
      .map((row) => {
        const id = row.course?.id || row.courseId || ""
        const title = isAr
          ? row.course?.titleAr || row.course?.title || id
          : row.course?.title || row.course?.titleAr || id
        return id ? { id, title } : null
      })
      .filter(Boolean) as Array<{ id: string; title: string }>
  }, [enrolledRes, isAr])

  useEffect(() => {
    if (!mathapexSuiteEnabled) return
    if (courseId) return
    if (enrolledCourses[0]?.id) setCourseId(enrolledCourses[0].id)
  }, [mathapexSuiteEnabled, courseId, enrolledCourses])

  const { data: leaderboardRes, loading: lbLoading, refetch: refetchLb } = useApi(
    () =>
      enabled
        ? api.getGamificationLeaderboard({
            period,
            limit: 50,
            ...(mathapexSuiteEnabled && courseId ? { courseId } : {}),
          })
        : Promise.resolve({ success: true, data: [] }),
    { deps: [enabled, period, courseId, mathapexSuiteEnabled] },
  )
  const { data: challengesRes, loading: chLoading, refetch: refetchCh } = useApi(
    () => (enabled ? api.getGamificationChallenges() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )
  const { data: rewardsRes, loading: rwLoading, refetch: refetchRw } = useApi(
    () => (enabled ? api.getGamificationRewards() : Promise.resolve({ success: true, data: null })),
    { deps: [enabled] },
  )
  const { data: xpRulesRes } = useApi(
    () => (enabled ? api.getGamificationXpRules() : Promise.resolve({ success: true, data: { rules: [] } })),
    { deps: [enabled] },
  )

  const profile = profileRes as {
    totalXp?: number
    lifetimePoints?: number
    availablePoints?: number
    level?: number
    currentStreak?: number
    longestStreak?: number
    rank?: number
    recentActivity?: Array<{
      actionType: string
      xpDelta: number
      pointsDelta: number
      reason?: string
      createdAt: string
    }>
  } | null

  const badges = useMemo(() => {
    const raw = badgesRes as Array<{ id: string; name: string; nameAr?: string; earned: boolean; rarity: string; xpReward: number }> | { data?: unknown[] } | null
    return Array.isArray(raw) ? raw : (raw as { data?: unknown[] })?.data ?? []
  }, [badgesRes]) as Array<{ id: string; name: string; nameAr?: string; earned: boolean; rarity: string; xpReward: number }>

  const leaderboard = useMemo(() => {
    const raw = leaderboardRes as
      | Array<{ rank: number; name: string; avatar?: string; totalXp: number; lifetimePoints?: number; level: number; isCurrentUser?: boolean }>
      | { rows?: unknown[]; data?: unknown[] }
      | null
    if (Array.isArray(raw)) return raw
    if (raw && Array.isArray(raw.rows)) return raw.rows
    if (raw && Array.isArray(raw.data)) {
      const nested = raw.data as unknown
      if (Array.isArray(nested)) return nested
      if (nested && typeof nested === "object" && Array.isArray((nested as { rows?: unknown[] }).rows)) {
        return (nested as { rows: unknown[] }).rows
      }
    }
    return []
  }, [leaderboardRes]) as Array<{ rank: number; name: string; avatar?: string; totalXp: number; lifetimePoints?: number; level: number; isCurrentUser?: boolean }>

  const challenges = useMemo(() => {
    const raw = challengesRes as Array<{ id: string; title: string; titleAr?: string; targetValue: number; progress: number; completed: boolean; claimed: boolean; xpReward: number }> | { data?: unknown[] } | null
    return Array.isArray(raw) ? raw : (raw as { data?: unknown[] })?.data ?? []
  }, [challengesRes]) as Array<{ id: string; title: string; titleAr?: string; targetValue: number; progress: number; completed: boolean; claimed: boolean; xpReward: number }>

  const rewardsData = rewardsRes as { availablePoints?: number; rewards?: Array<{ id: string; title: string; titleAr?: string; costPoints: number; canAfford: boolean; outOfStock: boolean }> } | null
  const rewards = rewardsData?.rewards ?? []

  const xpRules = useMemo(() => {
    const raw = xpRulesRes as { rules?: Array<{ category: string; categoryLabel: string; labelEn: string; labelAr: string; xp: number }> } | null
    const rules = raw?.rules ?? []
    const grouped = new Map<string, typeof rules>()
    for (const r of rules) {
      const list = grouped.get(r.category) ?? []
      list.push(r)
      grouped.set(r.category, list)
    }
    return grouped
  }, [xpRulesRes])

  const xpForNextLevel = useMemo(() => {
    const level = profile?.level ?? 1
    const nextThreshold = Math.pow(level, 2) * 100
    const prevThreshold = Math.pow(level - 1, 2) * 100
    const current = profile?.totalXp ?? 0
    const pct = nextThreshold > prevThreshold
      ? Math.min(100, ((current - prevThreshold) / (nextThreshold - prevThreshold)) * 100)
      : 0
    return { pct, nextThreshold, current }
  }, [profile])

  const handleClaim = async (id: string) => {
    const res = await api.claimGamificationChallenge(id)
    if (res.success) {
      showToast(isAr ? "تم المطالبة بالمكافأة" : "Reward claimed", "success")
      refetchCh()
      refetchProfile()
    } else {
      showToast(res.message || "Error", "error")
    }
  }

  const handleRedeem = async (id: string) => {
    const res = await api.redeemGamificationReward(id)
    if (res.success) {
      showToast(isAr ? "تم استبدال المكافأة" : "Reward redeemed", "success")
      refetchRw()
      refetchProfile()
    } else {
      showToast(res.message || "Error", "error")
    }
  }

  if (!themeCtx || themeCtx.loading || !enabled) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const tabs: { key: Tab; label: string; icon: typeof Trophy }[] = [
    { key: "overview", label: isAr ? "نظرة عامة" : "Overview", icon: Zap },
    { key: "achievements", label: isAr ? "الإنجازات" : "Achievements", icon: Award },
    { key: "leaderboard", label: isAr ? "المتصدرون" : "Leaderboard", icon: Trophy },
    { key: "challenges", label: isAr ? "التحديات" : "Challenges", icon: Target },
    { key: "rewards", label: isAr ? "المكافآت" : "Rewards", icon: Gift },
  ]

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
          <Trophy className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{isAr ? "التلعيب" : "Gamification"}</h1>
          <p className="text-muted-foreground text-sm">
            {isAr ? "اكسب XP، اجمع الشارات، وتنافس مع الآخرين" : "Earn XP, collect badges, and compete"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            size="sm"
            variant={tab === key ? "default" : "outline"}
            onClick={() => setTab(key)}
          >
            <Icon className="w-4 h-4 mr-1" />
            {label}
          </Button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid md:grid-cols-2 gap-4">
          {profileLoading ? (
            <div className="col-span-2 flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
          ) : (
            <>
              <div className="rounded-2xl border p-6 space-y-4 bg-gradient-to-br from-primary/5 to-transparent">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-muted-foreground">{isAr ? "المستوى" : "Level"}</p>
                    <p className="text-4xl font-bold">{profile?.level ?? 1}</p>
                  </div>
                  <Star className="w-8 h-8 text-amber-500" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{profile?.totalXp ?? 0} XP</span>
                    <span>{Math.round(xpForNextLevel.pct)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${xpForNextLevel.pct}%` }} />
                  </div>
                </div>
                <div className={`grid gap-3 text-sm ${mathapexSuiteEnabled ? "grid-cols-3" : "grid-cols-2"}`}>
                  <div className="rounded-xl bg-background border p-3">
                    <p className="text-muted-foreground">
                      {mathapexSuiteEnabled
                        ? isAr ? "نقاط مدى الحياة" : "Lifetime Points"
                        : isAr ? "النقاط" : "Points"}
                    </p>
                    <p className="text-xl font-semibold">
                      {mathapexSuiteEnabled
                        ? profile?.lifetimePoints ?? 0
                        : profile?.availablePoints ?? 0}
                    </p>
                  </div>
                  {mathapexSuiteEnabled && (
                    <div className="rounded-xl bg-background border p-3">
                      <p className="text-muted-foreground">{isAr ? "النقاط المتاحة" : "Available Points"}</p>
                      <p className="text-xl font-semibold">{profile?.availablePoints ?? 0}</p>
                    </div>
                  )}
                  <div className="rounded-xl bg-background border p-3">
                    <p className="text-muted-foreground">{isAr ? "الترتيب" : "Rank"}</p>
                    <p className="text-xl font-semibold">#{profile?.rank ?? "—"}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <h2 className="font-semibold">{isAr ? "سلسلة النشاط" : "Activity Streak"}</h2>
                </div>
                <p className="text-3xl font-bold">{profile?.currentStreak ?? 0} {isAr ? "يوم" : "days"}</p>
                <p className="text-sm text-muted-foreground">
                  {isAr ? "أطول سلسلة:" : "Longest:"} {profile?.longestStreak ?? 0} {isAr ? "يوم" : "days"}
                </p>
                <div className="space-y-2 pt-2">
                  <h3 className="text-sm font-medium">{isAr ? "آخر النشاط" : "Recent Activity"}</h3>
                  {(profile?.recentActivity ?? []).slice(0, 5).map((a, i) => (
                    <div key={i} className="flex justify-between gap-3 border-b pb-1 text-sm">
                      <span className="text-muted-foreground">
                        {a.reason || a.actionType}
                      </span>
                      <span className="shrink-0 font-medium text-primary">
                        +{mathapexSuiteEnabled ? `${a.pointsDelta} pts` : `${a.xpDelta} XP`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
          {xpRules.size > 0 && (
            <div className="md:col-span-2 rounded-2xl border p-6 space-y-4">
              <h2 className="font-semibold">{isAr ? "طرق كسب XP" : "Ways to earn XP"}</h2>
              <div className="grid md:grid-cols-2 gap-6">
                {Array.from(xpRules.entries()).map(([category, rules]) => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-sm font-medium text-primary">
                      {isAr
                        ? ({
                            learning: "التعلم والمشاركة",
                            sessions: "حضور الجلسات",
                            community: "المشاركة المجتمعية",
                            renewal: "مكافآت التجديد",
                            quiz: "مكافآت الاختبارات",
                          }[category] ?? rules[0]?.categoryLabel)
                        : rules[0]?.categoryLabel}
                    </h3>
                    <ul className="space-y-1.5">
                      {rules.map((r) => (
                        <li key={r.labelEn} className="flex justify-between text-sm gap-2">
                          <span className="text-muted-foreground">{isAr ? r.labelAr : r.labelEn}</span>
                          <span className="font-medium text-amber-600 shrink-0">+{r.xp} XP</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "achievements" && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {badgesLoading ? (
            <div className="col-span-full flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
          ) : badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl border p-4 text-center space-y-2 transition ${b.earned ? "border-primary bg-primary/5" : "opacity-50 grayscale"}`}
            >
              <Award className={`w-10 h-10 mx-auto ${b.earned ? "text-primary" : "text-muted-foreground"}`} />
              <p className="font-medium text-sm">{isAr && b.nameAr ? b.nameAr : b.name}</p>
              <p className="text-xs text-muted-foreground">{b.rarity} · +{b.xpReward} XP</p>
            </div>
          ))}
        </div>
      )}

      {tab === "leaderboard" && (
        <div className="space-y-4">
          {mathapexSuiteEnabled && enrolledCourses.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {enrolledCourses.map((c) => (
                <Button
                  key={c.id}
                  size="sm"
                  variant={courseId === c.id ? "default" : "outline"}
                  onClick={() => setCourseId(c.id)}
                >
                  {c.title}
                </Button>
              ))}
            </div>
          ) : null}
          <div className="flex gap-2">
            {(["all", "week", "month"] as const).map((p) => (
              <Button key={p} size="sm" variant={period === p ? "default" : "outline"} onClick={() => setPeriod(p)}>
                {p === "all" ? (isAr ? "الكل" : "All") : p === "week" ? (isAr ? "أسبوع" : "Week") : (isAr ? "شهر" : "Month")}
              </Button>
            ))}
          </div>
          {lbLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
          ) : (
            <div className="rounded-xl border overflow-hidden">
              {leaderboard.map((row) => (
                <div
                  key={row.rank}
                  className={`flex items-center justify-between p-4 border-b last:border-0 ${row.isCurrentUser ? "bg-primary/10" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold w-8">#{row.rank}</span>
                    {mathapexSuiteEnabled && (
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={row.avatar || undefined} />
                        <AvatarFallback>{row.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                      </Avatar>
                    )}
                    <span className={`break-words ${row.isCurrentUser ? "font-semibold" : ""}`}>{row.name}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {mathapexSuiteEnabled
                      ? `${row.lifetimePoints ?? 0} ${isAr ? "نقطة" : "points"}`
                      : `${row.totalXp} XP · ${isAr ? "مستوى" : "Lv"} ${row.level}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "challenges" && (
        <div className="space-y-4">
          {chLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
          ) : challenges.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{isAr ? "لا تحديات نشطة" : "No active challenges"}</p>
          ) : challenges.map((c) => {
            const pct = c.targetValue > 0 ? Math.min(100, (c.progress / c.targetValue) * 100) : 0
            return (
              <div key={c.id} className="rounded-xl border p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-semibold">{isAr && c.titleAr ? c.titleAr : c.title}</h3>
                    <p className="text-sm text-muted-foreground">+{c.xpReward} XP</p>
                  </div>
                  {c.completed && !c.claimed && (
                    <Button size="sm" onClick={() => handleClaim(c.id)}>{isAr ? "مطالبة" : "Claim"}</Button>
                  )}
                  {c.claimed && <span className="text-xs text-green-600">{isAr ? "تمت المطالبة" : "Claimed"}</span>}
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">{c.progress} / {c.targetValue}</p>
              </div>
            )
          })}
        </div>
      )}

      {tab === "rewards" && (
        <div className="space-y-4">
          <div className="rounded-xl border p-4 flex items-center justify-between">
            <span>{isAr ? "نقاطك المتاحة" : "Your available points"}</span>
            <span className="text-2xl font-bold text-primary">{rewardsData?.availablePoints ?? 0}</span>
          </div>
          {rwLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {rewards.map((r) => (
                <div key={r.id} className="rounded-xl border p-4 flex flex-col gap-3">
                  <div>
                    <h3 className="font-semibold">{isAr && r.titleAr ? r.titleAr : r.title}</h3>
                    <p className="text-sm text-muted-foreground">{r.costPoints} {isAr ? "نقطة" : "points"}</p>
                  </div>
                  <Button
                    size="sm"
                    disabled={!r.canAfford || r.outOfStock}
                    onClick={() => handleRedeem(r.id)}
                  >
                    {r.outOfStock ? (isAr ? "نفذت" : "Out of stock") : (isAr ? "استبدال" : "Redeem")}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
