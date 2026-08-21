"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Camera, Check, Lock, Star, Trophy } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { safeStr } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import api from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isDrMohamedWaleedTenantConfig } from "@/lib/is-drmohamed-waleed-tenant"

export default function ProfilePage() {
  const { locale, dir, t } = useI18n()
  const { user, showToast, refreshUser } = useStore()
  const themeCtx = useThemeConfigOptional()
  const identityLocked =
    themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false
  const showParentPhone =
    user?.role === "student" &&
    isDrMohamedWaleedTenantConfig(
      themeCtx?.config,
      typeof window !== "undefined" ? window.location.host : undefined,
    )
  const mathapexSuiteEnabled = identityLocked
  const { data: gamificationProfile } = useApi<{
    lifetimePoints?: number
    availablePoints?: number
    rank?: number
  } | null>(
    () =>
      mathapexSuiteEnabled
        ? api.getGamificationProfile()
        : Promise.resolve({ success: true, data: null }),
    { deps: [mathapexSuiteEnabled] },
  )
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState(user?.name ?? (locale === "ar" ? "أحمد الشمري" : "Ahmed Al-Shammari"))
  const [email, setEmail] = useState(user?.email ?? "ahmed@example.com")
  const [phone, setPhone] = useState(user?.phone ?? "+966 50 123 4567")
  const [parentPhone, setParentPhone] = useState(user?.parentPhone ?? "")
  const [city, setCity] = useState(user?.city ?? (locale === "ar" ? "الرياض" : "Riyadh"))
  const [bio, setBio] = useState(user?.bio ?? (locale === "ar" ? "مطور ويب شغوف بالتعلّم المستمر وبناء تطبيقات ويب حديثة." : "Passionate web developer who loves continuous learning and building modern web applications."))
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name ?? "")
      setEmail(user.email ?? "")
      setPhone(user.phone ?? "")
      setParentPhone(user.parentPhone ?? "")
      setCity(user.city ?? "")
      setBio(user.bio ?? "")
    }
  }, [user])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api.updateProfile({
        ...(identityLocked ? {} : { name, email }),
        phone,
        city,
        bio,
        ...(showParentPhone ? { parentPhone } : {}),
      })
      if (res.success) {
        await refreshUser()
        setSaved(true)
        showToast(locale === "ar" ? "تم حفظ التغييرات بنجاح" : "Changes saved successfully", "success")
        setTimeout(() => setSaved(false), 3000)
      } else {
        showToast(res.message ?? (locale === "ar" ? "فشل الحفظ" : "Failed to save"), "error")
      }
    } catch {
      showToast(locale === "ar" ? "حدث خطأ" : "Something went wrong", "error")
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      showToast(locale === "ar" ? "كلمات المرور غير متطابقة" : "Passwords do not match", "error")
      return
    }
    if (!currentPassword || !newPassword) {
      showToast(locale === "ar" ? "يرجى ملء جميع الحقول" : "Please fill all fields", "error")
      return
    }
    setChangingPassword(true)
    try {
      const res = await api.changePassword(currentPassword, newPassword)
      if (res.success) {
        showToast(locale === "ar" ? "تم تحديث كلمة المرور بنجاح" : "Password updated successfully", "success")
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      } else {
        showToast(res.message ?? (locale === "ar" ? "فشل تحديث كلمة المرور" : "Failed to update password"), "error")
      }
    } catch {
      showToast(locale === "ar" ? "حدث خطأ" : "Something went wrong", "error")
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div dir={dir}>
      <h2 className="text-2xl font-bold mb-6">{t("dashboard.profileSettings")}</h2>

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2 text-green-700"
        >
          <Check className="w-5 h-5" />
          <span>{locale === "ar" ? "تم حفظ التغييرات بنجاح" : "Changes saved successfully"}</span>
        </motion.div>
      )}

      <div className="space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[20px] border border-border p-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mb-8">
            <div className="relative">
              <Avatar className="w-24 h-24">
                <AvatarImage src={user?.avatar ?? "/user-avatar.png"} />
                <AvatarFallback className="text-2xl">AS</AvatarFallback>
              </Avatar>
              <button className="absolute -bottom-1 -end-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white shadow-lg">
                <Camera className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="font-bold text-lg">{safeStr(user?.name, locale === "ar" ? "أحمد الشمري" : "Ahmed Al-Shammari")}</h3>
              <p className="text-muted-foreground text-sm">{user?.email ?? "ahmed@example.com"}</p>
            </div>
          </div>

          {mathapexSuiteEnabled && (
            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Star className="h-4 w-4 text-amber-500" />
                  {locale === "ar" ? "نقاط مدى الحياة" : "Lifetime Points"}
                </div>
                <p className="text-2xl font-extrabold text-[#0F172A]">
                  {gamificationProfile?.lifetimePoints ?? 0}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Trophy className="h-4 w-4 text-primary" />
                  {locale === "ar" ? "الترتيب" : "Rank"}
                </div>
                <p className="text-2xl font-extrabold text-[#0F172A]">
                  #{gamificationProfile?.rank ?? "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 text-sm text-muted-foreground">
                  {locale === "ar" ? "النقاط المتاحة" : "Available Points"}
                </div>
                <p className="text-2xl font-extrabold text-[#0F172A]">
                  {gamificationProfile?.availablePoints ?? 0}
                </p>
                <Link
                  href="/dashboard/gamification?tab=leaderboard"
                  className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                >
                  {locale === "ar" ? "عرض لوحة المتصدرين" : "View leaderboard"}
                </Link>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>{locale === "ar" ? "الاسم الكامل" : "Full Name"}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                readOnly={identityLocked}
                disabled={identityLocked}
                className="rounded-xl h-12"
              />
            </div>
            <div className="space-y-2">
              <Label>{locale === "ar" ? "البريد الإلكتروني" : "Email"}</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={identityLocked}
                disabled={identityLocked}
                className="rounded-xl h-12"
                dir="ltr"
              />
            </div>
            {identityLocked && (
              <p className="text-xs text-muted-foreground md:col-span-2">
                {locale === "ar"
                  ? "لتغيير الاسم أو البريد الإلكتروني، تواصل مع إدارة الأكاديمية."
                  : "Contact the academy administration to change your name or email."}
              </p>
            )}
            <div className="space-y-2">
              <Label>{locale === "ar" ? "رقم الهاتف" : "Phone"}</Label>
              <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl h-12" dir="ltr" />
            </div>
            {showParentPhone && (
              <div className="space-y-2">
                <Label>{locale === "ar" ? "رقم هاتف ولي الأمر" : "Parent Phone"}</Label>
                <Input type="tel" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className="rounded-xl h-12" dir="ltr" />
              </div>
            )}
            <div className="space-y-2">
              <Label>{locale === "ar" ? "المدينة" : "City"}</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl h-12" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{locale === "ar" ? "نبذة عنك" : "Bio"}</Label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="rounded-xl min-h-[100px]"
              />
            </div>
          </div>

          <div className="mt-6">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-gradient-to-r from-primary to-primary/90 text-white px-8"
            >
              {saving
                ? locale === "ar" ? "جاري الحفظ..." : "Saving..."
                : t("dashboard.save")}
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-[20px] border border-border p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <Lock className="w-5 h-5 text-destructive" />
            </div>
            <h3 className="font-bold text-lg">{locale === "ar" ? "تغيير كلمة المرور" : "Change Password"}</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label>{locale === "ar" ? "كلمة المرور الحالية" : "Current Password"}</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="rounded-xl h-12" />
            </div>
            <div className="space-y-2">
              <Label>{locale === "ar" ? "كلمة المرور الجديدة" : "New Password"}</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="rounded-xl h-12" />
            </div>
            <div className="space-y-2">
              <Label>{locale === "ar" ? "تأكيد كلمة المرور" : "Confirm Password"}</Label>
              <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="rounded-xl h-12" />
            </div>
          </div>

          <div className="mt-6">
            <Button variant="outline" className="rounded-xl" onClick={handlePasswordChange} disabled={changingPassword}>
              {changingPassword ? (locale === "ar" ? "جاري التحديث..." : "Updating...") : (locale === "ar" ? "تحديث كلمة المرور" : "Update Password")}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
