"use client"

import { useEffect, useState } from "react"
import { Loader2, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type GamificationSettingsForm = {
  leaderboard_enabled: boolean
  challenges_enabled: boolean
  rewards_enabled: boolean
  exam_points_per_correct_answer: string
  xp_lesson_complete: string
  xp_course_complete: string
  xp_exam_pass: string
  xp_daily_login: string
  xp_certificate: string
  xp_view_recap_video: string
  xp_finish_profile: string
  xp_upload_social_profiles: string
  xp_completed_level: string
  xp_completed_grade: string
  xp_upload_photo: string
  xp_upload_password: string
  xp_submit_project: string
  xp_upload_project_presentation: string
  xp_session_join_on_time: string
  xp_community_announcement: string
  xp_subscription_renewal_3m: string
  xp_subscription_renewal_6m: string
  xp_subscription_renewal_12m: string
  xp_quiz_24h_score_5_6: string
  xp_quiz_24h_score_7_9: string
  xp_session_quiz_24h_1_3: string
  xp_session_quiz_24h_2_3: string
}

const defaults: GamificationSettingsForm = {
  leaderboard_enabled: true,
  challenges_enabled: true,
  rewards_enabled: true,
  exam_points_per_correct_answer: "1",
  xp_lesson_complete: "10",
  xp_course_complete: "100",
  xp_exam_pass: "50",
  xp_daily_login: "5",
  xp_certificate: "75",
  xp_view_recap_video: "25",
  xp_finish_profile: "25",
  xp_upload_social_profiles: "25",
  xp_completed_level: "50",
  xp_completed_grade: "200",
  xp_upload_photo: "25",
  xp_upload_password: "25",
  xp_submit_project: "50",
  xp_upload_project_presentation: "100",
  xp_session_join_on_time: "50",
  xp_community_announcement: "5",
  xp_subscription_renewal_3m: "1000",
  xp_subscription_renewal_6m: "4000",
  xp_subscription_renewal_12m: "10000",
  xp_quiz_24h_score_5_6: "20",
  xp_quiz_24h_score_7_9: "30",
  xp_session_quiz_24h_1_3: "30",
  xp_session_quiz_24h_2_3: "50",
}

const XP_GROUPS: { titleEn: string; titleAr: string; keys: (keyof GamificationSettingsForm)[] }[] = [
  {
    titleEn: "Core activity",
    titleAr: "النشاط الأساسي",
    keys: ["xp_lesson_complete", "xp_course_complete", "xp_exam_pass", "xp_daily_login", "xp_certificate"],
  },
  {
    titleEn: "Learning & participation",
    titleAr: "التعلم والمشاركة",
    keys: [
      "xp_view_recap_video",
      "xp_finish_profile",
      "xp_upload_social_profiles",
      "xp_upload_photo",
      "xp_upload_password",
      "xp_submit_project",
      "xp_upload_project_presentation",
      "xp_completed_level",
      "xp_completed_grade",
    ],
  },
  {
    titleEn: "Sessions & community",
    titleAr: "الجلسات والمجتمع",
    keys: ["xp_session_join_on_time", "xp_community_announcement"],
  },
  {
    titleEn: "Renewal rewards",
    titleAr: "مكافآت التجديد",
    keys: ["xp_subscription_renewal_3m", "xp_subscription_renewal_6m", "xp_subscription_renewal_12m"],
  },
  {
    titleEn: "Quiz bonus",
    titleAr: "مكافآت الاختبارات",
    keys: ["xp_quiz_24h_score_5_6", "xp_quiz_24h_score_7_9", "xp_session_quiz_24h_1_3", "xp_session_quiz_24h_2_3"],
  },
]

const XP_LABELS: Record<string, { en: string; ar: string }> = {
  xp_lesson_complete: { en: "Lesson complete", ar: "إكمال درس" },
  xp_course_complete: { en: "Course complete", ar: "إكمال دورة" },
  xp_exam_pass: { en: "Exam pass", ar: "اجتياز امتحان" },
  xp_daily_login: { en: "Daily login", ar: "تسجيل دخول يومي" },
  xp_certificate: { en: "Certificate", ar: "شهادة" },
  xp_view_recap_video: { en: "View recap video", ar: "مشاهدة فيديو recap" },
  xp_finish_profile: { en: "Finish profile", ar: "إكمال الملف الشخصي" },
  xp_upload_social_profiles: { en: "Upload social profiles", ar: "رفع حسابات التواصل" },
  xp_upload_photo: { en: "Upload profile photo", ar: "رفع صورة الملف" },
  xp_upload_password: { en: "Update password", ar: "تحديث كلمة المرور" },
  xp_submit_project: { en: "Submit project", ar: "تسليم مشروع" },
  xp_upload_project_presentation: { en: "Upload project presentation", ar: "رفع عرض المشروع" },
  xp_completed_level: { en: "Completed level", ar: "إكمال مستوى" },
  xp_completed_grade: { en: "Completed grade", ar: "إكمال الصف الدراسي" },
  xp_session_join_on_time: { en: "Join session on time", ar: "حضور الجلسة في الموعد" },
  xp_community_announcement: { en: "Announcement channel interaction", ar: "التفاعل في قنوات الإعلانات" },
  xp_subscription_renewal_3m: { en: "Renewal (3 months)", ar: "تجديد (3 أشهر)" },
  xp_subscription_renewal_6m: { en: "Renewal (6 months)", ar: "تجديد (6 أشهر)" },
  xp_subscription_renewal_12m: { en: "Renewal (12 months)", ar: "تجديد (12 شهر)" },
  xp_quiz_24h_score_5_6: { en: "Quiz within 24h (50–60%)", ar: "اختبار خلال 24 س (50–60%)" },
  xp_quiz_24h_score_7_9: { en: "Quiz within 24h (70–90%)", ar: "اختبار خلال 24 س (70–90%)" },
  xp_session_quiz_24h_1_3: { en: "Session quiz within 24h (1/3)", ar: "اختبار الجلسة (1/3)" },
  xp_session_quiz_24h_2_3: { en: "Session quiz within 24h (2/3)", ar: "اختبار الجلسة (2/3)" },
}

export default function TeacherGamificationSettingsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const mathapex =
    (themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false) ||
    (typeof window !== "undefined" && isMathapexTenantHost(window.location.hostname))
  const { showToast } = useStore()
  const [form, setForm] = useState<GamificationSettingsForm>(defaults)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!mathapex) {
      setLoading(false)
      return
    }
    setLoading(true)
    api
      .getInstructorGamificationSettings()
      .then((res) => {
        const d = (res.data ?? {}) as Record<string, unknown>
        setForm({
          ...defaults,
          leaderboard_enabled: d.leaderboard_enabled !== false,
          challenges_enabled: d.challenges_enabled !== false,
          rewards_enabled: d.rewards_enabled !== false,
          exam_points_per_correct_answer: String(
            d.exam_points_per_correct_answer ?? defaults.exam_points_per_correct_answer,
          ),
          ...Object.fromEntries(
            Object.keys(defaults)
              .filter((k) => k.startsWith("xp_"))
              .map((k) => [k, String(d[k] ?? defaults[k as keyof GamificationSettingsForm])]),
          ),
        } as GamificationSettingsForm)
      })
      .finally(() => setLoading(false))
  }, [mathapex])

  const handleSave = async () => {
    setSaving(true)
    try {
      const settings: Record<string, string> = {
        leaderboard_enabled: String(form.leaderboard_enabled),
        challenges_enabled: String(form.challenges_enabled),
        rewards_enabled: String(form.rewards_enabled),
        exam_points_per_correct_answer: String(form.exam_points_per_correct_answer || "1"),
      }
      for (const key of Object.keys(defaults)) {
        if (key.startsWith("xp_")) {
          settings[key] = form[key as keyof GamificationSettingsForm] as string
        }
      }
      const res = await api.updateInstructorGamificationSettings(settings)
      if (res.success) showToast(isAr ? "تم الحفظ" : "Saved", "success")
      else showToast(res.message || "Error", "error")
    } finally {
      setSaving(false)
    }
  }

  if (!mathapex) {
    return (
      <div className="p-6 text-sm text-[#64748B]">
        {isAr ? "هذه الصفحة متاحة لـ MathApex فقط" : "This page is available for MathApex only"}
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold">{isAr ? "إعدادات النقاط" : "Points Settings"}</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="rounded-xl border p-6 space-y-8">
          <div className="space-y-3">
            <h2 className="font-semibold">{isAr ? "الميزات الفرعية" : "Sub-features"}</h2>
            {(
              [
                ["leaderboard_enabled", isAr ? "لوحة المتصدرين" : "Leaderboard"],
                ["challenges_enabled", isAr ? "التحديات" : "Challenges"],
                ["rewards_enabled", isAr ? "متجر المكافآت" : "Rewards store"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-semibold">
              {isAr ? "نقاط الامتحان" : "Exam points"}
            </h2>
            <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
              <span className="text-sm">
                {isAr ? "نقاط لكل إجابة صحيحة" : "Points per correct answer"}
              </span>
              <input
                className="border rounded-lg px-2 py-1.5 w-20 text-end text-sm"
                type="number"
                min={0}
                value={form.exam_points_per_correct_answer}
                onChange={(e) => setForm({ ...form, exam_points_per_correct_answer: e.target.value })}
              />
            </div>
          </div>

          {XP_GROUPS.map((group) => (
            <div key={group.titleEn} className="space-y-3">
              <h2 className="font-semibold">{isAr ? group.titleAr : group.titleEn}</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {group.keys.map((key) => {
                  const label = XP_LABELS[key]
                  return (
                    <div key={key} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                      <span className="text-sm">{isAr ? label?.ar || key : label?.en || key}</span>
                      <input
                        className="border rounded-lg px-2 py-1.5 w-20 text-end text-sm"
                        type="number"
                        min={0}
                        value={form[key]}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ الإعدادات" : "Save Settings"}
          </Button>
        </div>
      )}
    </div>
  )
}
