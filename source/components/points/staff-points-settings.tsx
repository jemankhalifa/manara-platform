"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Coins, Plus, Save, Settings2, Trash2 } from "lucide-react"
import { api } from "@/lib/api"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

type ExamPointsTier = { minScore: number; points: number }

type StaffConfig = {
  examPointsEnabled: boolean
  examPointsDefault: number
  examPointsTiers: ExamPointsTier[]
  attendancePointsEnabled: boolean
  attendancePointsDefault: number
  homeworkPointsEnabled: boolean
  homeworkPointsDefault: number
  communityPointsEnabled: boolean
  communityPointsDefault: number
  bonusPointsDefault: number
}

const DEFAULT_EXAM_TIERS: ExamPointsTier[] = [
  { minScore: 60, points: 5 },
  { minScore: 90, points: 15 },
  { minScore: 100, points: 20 },
]

const defaultConfig: StaffConfig = {
  examPointsEnabled: false,
  examPointsDefault: 0,
  examPointsTiers: DEFAULT_EXAM_TIERS,
  attendancePointsEnabled: false,
  attendancePointsDefault: 0,
  homeworkPointsEnabled: false,
  homeworkPointsDefault: 0,
  communityPointsEnabled: false,
  communityPointsDefault: 0,
  bonusPointsDefault: 0,
}

type CategoryRow = {
  key: keyof StaffConfig
  enabledKey: keyof StaffConfig
  labelEn: string
  labelAr: string
  descEn: string
  descAr: string
}

const otherCategories: CategoryRow[] = [
  {
    key: "attendancePointsDefault",
    enabledKey: "attendancePointsEnabled",
    labelEn: "Attendance",
    labelAr: "الحضور",
    descEn: "Awarded when marked present",
    descAr: "تُمنح عند تسجيل الحضور",
  },
  {
    key: "homeworkPointsDefault",
    enabledKey: "homeworkPointsEnabled",
    labelEn: "Homework",
    labelAr: "الواجبات",
    descEn: "Awarded when homework is graded",
    descAr: "تُمنح عند تصحيح الواجب",
  },
  {
    key: "communityPointsDefault",
    enabledKey: "communityPointsEnabled",
    labelEn: "Community reactions",
    labelAr: "تفاعلات المجتمع",
    descEn: "Awarded when student post receives a like",
    descAr: "تُمنح عند تلقي إعجاب على منشور الطالب",
  },
]

export function StaffPointsSettings({ transferPath }: { transferPath: string }) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [config, setConfig] = useState<StaffConfig>(defaultConfig)
  const [walletBalance, setWalletBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [configRes, overviewRes] = await Promise.all([
      api.getStaffPointsConfig(),
      api.getInstructorPoints(),
    ])
    if (configRes.success && configRes.data) {
      const data = configRes.data as Partial<StaffConfig>
      setConfig({
        ...defaultConfig,
        ...data,
        examPointsTiers:
          Array.isArray(data.examPointsTiers) && data.examPointsTiers.length > 0
            ? [...data.examPointsTiers].sort((a, b) => a.minScore - b.minScore)
            : DEFAULT_EXAM_TIERS,
      })
    }
    if (overviewRes.success && overviewRes.data) {
      const d = overviewRes.data as { wallet?: { balance?: number } }
      setWalletBalance(d.wallet?.balance ?? 0)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateTier = (index: number, field: keyof ExamPointsTier, value: number) => {
    setConfig((c) => {
      const tiers = [...c.examPointsTiers]
      tiers[index] = { ...tiers[index], [field]: value }
      return { ...c, examPointsTiers: tiers.sort((a, b) => a.minScore - b.minScore) }
    })
  }

  const addTier = () => {
    setConfig((c) => ({
      ...c,
      examPointsTiers: [...c.examPointsTiers, { minScore: 0, points: 0 }].sort(
        (a, b) => a.minScore - b.minScore
      ),
    }))
  }

  const removeTier = (index: number) => {
    setConfig((c) => ({
      ...c,
      examPointsTiers: c.examPointsTiers.filter((_, i) => i !== index),
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage("")
    const res = await api.updateStaffPointsConfig(config)
    setSaving(false)
    if (res.success) {
      setMessage(isAr ? "تم حفظ الإعدادات" : "Settings saved")
    } else {
      setMessage(res.message || (isAr ? "فشل الحفظ" : "Save failed"))
    }
  }

  if (loading) {
    return <div className="animate-pulse h-64 bg-white rounded-2xl" />
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
            <Settings2 className="w-7 h-7 text-emerald-600" />
            {isAr ? "إعدادات نقاط الأنشطة" : "Activity Points Settings"}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr
              ? "حدد النقاط الافتراضية لكل نوع نشاط. يمكنك تجاوزها لكل نشاط على حدة."
              : "Set default points per activity type. Override on individual activities when needed."}
          </p>
        </div>
        <Link href={transferPath}>
          <Button variant="outline" className="rounded-xl gap-2">
            <Coins className="w-4 h-4" />
            {isAr ? "تحويل النقاط" : "Transfer Points"}
          </Button>
        </Link>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-5 text-white">
        <p className="text-sm text-white/70">{isAr ? "رصيد محفظتك" : "Your wallet balance"}</p>
        <p className="text-3xl font-black mt-1">{walletBalance.toLocaleString()}</p>
        <p className="text-xs text-white/50 mt-2">
          {isAr ? "تُخصم المكافآت التلقائية من رصيدك" : "Auto-awards are deducted from your wallet"}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <div className="py-3 border-b border-[#E2E8F0]/60">
          <label className="flex items-center gap-2 font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={config.examPointsEnabled}
              onChange={(e) => setConfig((c) => ({ ...c, examPointsEnabled: e.target.checked }))}
              className="rounded"
            />
            {isAr ? "الامتحانات" : "Exams"}
          </label>
          <p className="text-xs text-[#64748B] mt-1 ms-6">
            {isAr
              ? "تُمنح عند النجاح في الامتحان لأول مرة حسب نسبة الدرجة"
              : "Awarded on first exam pass based on score percentage"}
          </p>

          {config.examPointsEnabled && (
            <div className="mt-4 ms-6 space-y-3">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-semibold text-[#64748B] px-1">
                <span>{isAr ? "الحد الأدنى للدرجة %" : "Min score %"}</span>
                <span>{isAr ? "النقاط" : "Points"}</span>
                <span className="w-8" />
              </div>
              {config.examPointsTiers.map((tier, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={tier.minScore}
                    onChange={(e) => updateTier(index, "minScore", Number(e.target.value) || 0)}
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={tier.points}
                    onChange={(e) => updateTier(index, "points", Number(e.target.value) || 0)}
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeTier(index)}
                    disabled={config.examPointsTiers.length <= 1}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label={isAr ? "حذف المستوى" : "Remove tier"}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addTier}
                className="rounded-xl gap-1 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                {isAr ? "إضافة مستوى" : "Add tier"}
              </Button>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? "يحصل الطالب على نقاط أعلى مستوى يحققه. مثال: 60% → 5 نقاط، 90% → 15 نقطة، 100% → 20 نقطة."
                  : "Students earn the highest tier they qualify for. Example: 60% → 5 pts, 90% → 15 pts, 100% → 20 pts."}
              </p>
            </div>
          )}
        </div>

        {otherCategories.map((cat) => (
          <div
            key={cat.key}
            className="flex flex-col sm:flex-row sm:items-center gap-3 py-3 border-b border-[#E2E8F0]/60 last:border-0"
          >
            <div className="flex-1">
              <label className="flex items-center gap-2 font-semibold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config[cat.enabledKey])}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, [cat.enabledKey]: e.target.checked }))
                  }
                  className="rounded"
                />
                {isAr ? cat.labelAr : cat.labelEn}
              </label>
              <p className="text-xs text-[#64748B] mt-1 ms-6">{isAr ? cat.descAr : cat.descEn}</p>
            </div>
            <div className="w-full sm:w-32">
              <input
                type="number"
                min={0}
                disabled={!config[cat.enabledKey]}
                value={config[cat.key] as number}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, [cat.key]: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm disabled:opacity-50"
                placeholder={isAr ? "نقاط" : "Points"}
              />
            </div>
          </div>
        ))}

        <div className="pt-2 border-t border-[#E2E8F0]">
          <label className="block text-sm font-semibold text-[#0F172A] mb-1">
            {isAr ? "المكافأة الافتراضية (تحويل يدوي)" : "Default bonus (manual transfer)"}
          </label>
          <p className="text-xs text-[#64748B] mb-2">
            {isAr
              ? "يُستخدم كقيمة افتراضية عند تحويل نقاط للطالب"
              : "Prefills the amount when transferring points to a student"}
          </p>
          <input
            type="number"
            min={0}
            value={config.bonusPointsDefault}
            onChange={(e) =>
              setConfig((c) => ({ ...c, bonusPointsDefault: Number(e.target.value) || 0 }))
            }
            className="w-full sm:w-32 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
      </div>

      {message && (
        <p
          className={`text-sm ${message.includes("fail") || message.includes("فشل") ? "text-red-500" : "text-emerald-600"}`}
        >
          {message}
        </p>
      )}

      <Button
        onClick={handleSave}
        disabled={saving}
        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2"
      >
        <Save className="w-4 h-4" />
        {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ الإعدادات" : "Save Settings"}
      </Button>
    </div>
  )
}
