"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import Image from "next/image"
import { api, useApi } from "@/hooks/use-api"
import {
  User,
  Mail,
  Phone,
  FileText,
  Camera,
  CreditCard,
  Bell,
  Shield,
  Save,
  Globe,
  Wallet,
  Percent,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}

export default function InstructorSettingsPage() {
  const { locale, dir } = useI18n()
  const { user, refreshUser } = useStore()
  const isRTL = dir === "rtl"

  const { data: profileData } = useApi(() => api.getInstructorProfile())
  const profile = profileData as { name?: string; email?: string; phone?: string; bio?: string; instructorProfile?: { website?: string; twitter?: string; payoutMethod?: string; payoutEmail?: string; revenueShare?: number }; teacherProfile?: { website?: string; twitter?: string; payoutMethod?: string; payoutEmail?: string; revenueShare?: number } } | null

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    bio: "",
    website: "",
    twitter: "",
  })

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [payoutMethod, setPayoutMethod] = useState("vodafone_cash")
  const [payoutEmail, setPayoutEmail] = useState("")

  const revenueShare = profile?.instructorProfile?.revenueShare ?? profile?.teacherProfile?.revenueShare ?? 70

  useEffect(() => {
    if (profile) {
      const ip = profile.instructorProfile ?? profile.teacherProfile ?? {}
      setProfileForm({
        name: profile.name ?? user?.name ?? "",
        email: profile.email ?? user?.email ?? "",
        phone: profile.phone ?? user?.phone ?? "",
        bio: profile.bio ?? "",
        website: ip.website ?? "",
        twitter: ip.twitter ?? "",
      })
      setPayoutMethod(ip.payoutMethod ?? "vodafone_cash")
      setPayoutEmail(ip.payoutEmail ?? profile.email ?? "")
    }
  }, [profile, user])

  const [notifications, setNotifications] = useState({
    newEnrollment: true,
    newReview: true,
    newMessage: true,
    payoutComplete: true,
    weeklyReport: false,
    marketingEmails: false,
  })

  const [activeTab, setActiveTab] = useState<"profile" | "payment" | "notifications">("profile")
  const [profileSaving, setProfileSaving] = useState(false)
  const [paymentSaving, setPaymentSaving] = useState(false)
  const [notifSaving, setNotifSaving] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
  const [paymentSaved, setPaymentSaved] = useState(false)
  const [notifSaved, setNotifSaved] = useState(false)

  const handleSaveProfile = async () => {
    setProfileSaving(true)
    setProfileSaved(false)
    const [userRes, instructorRes] = await Promise.all([
      api.updateProfile({
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        bio: profileForm.bio,
      }),
      api.updateInstructorProfile({ website: profileForm.website, twitter: profileForm.twitter }),
    ])
    setProfileSaving(false)
    if (userRes.success || instructorRes.success) setProfileSaved(true)
  }

  const handleSavePayment = async () => {
    setPaymentSaving(true)
    setPaymentSaved(false)
    const res = await api.updateInstructorPayment({
      payoutMethod: payoutMethod,
      payoutEmail: payoutEmail,
    })
    setPaymentSaving(false)
    if (res.success) setPaymentSaved(true)
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarPreview(URL.createObjectURL(file))
    const res = await api.uploadAvatar(file)
    if (res.success && res.data?.avatar) {
      refreshUser?.()
    }
  }

  const tabs = [
    { key: "profile" as const, labelEn: "Profile", labelAr: "الملف الشخصي", icon: User },
    { key: "payment" as const, labelEn: "Payment", labelAr: "الدفع", icon: CreditCard },
    { key: "notifications" as const, labelEn: "Notifications", labelAr: "الإشعارات", icon: Bell },
  ]

  return (
    <div dir={dir} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">
          {locale === "ar" ? "الإعدادات" : "Settings"}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          {locale === "ar" ? "إدارة حسابك وتفضيلاتك" : "Manage your account and preferences"}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex gap-2 p-1 bg-[#F1F5F9] rounded-xl w-fit"
      >
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === tab.key
                ? "bg-white text-[#8B5CF6] shadow-sm"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {locale === "ar" ? tab.labelAr : tab.labelEn}
          </button>
        ))}
      </motion.div>

      {activeTab === "profile" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
        >
          <h3 className="text-lg font-bold text-[#0F172A] mb-6">
            {locale === "ar" ? "معلومات الملف الشخصي" : "Profile Information"}
          </h3>

          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarUpload} />
          <div className="flex flex-col sm:flex-row gap-6 mb-8">
            <div className="relative group">
              <div className="relative h-24 w-24 overflow-hidden rounded-2xl ring-2 ring-[#8B5CF6]/20">
                <Image src={avatarPreview || user?.avatar || "/user-avatar.png"} alt="" fill className="object-cover" />
              </div>
              <button onClick={() => fileInputRef.current?.click()} className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 rounded-2xl transition-colors">
                <Camera className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[#0F172A]">{profileForm.name}</p>
              <p className="text-xs text-[#8B5CF6] font-medium mt-0.5">
                {locale === "ar" ? "مدرّس" : "Instructor"}
              </p>
              <p className="text-xs text-[#94A3B8] mt-2">
                {locale === "ar" ? "JPG أو PNG. الحد الأقصى 2 ميجابايت" : "JPG or PNG. Max 2MB"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-2">
                {locale === "ar" ? "الاسم الكامل" : "Full Name"}
              </label>
              <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
                <User className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-2">
                {locale === "ar" ? "البريد الإلكتروني" : "Email"}
              </label>
              <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
                <Mail className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                {locale === "ar"
                  ? "يُستخدم لزر «تواصل بالبريد» على صفحة الدورة عند تفعيل الميزة."
                  : "Used for the Email button on course pages when the feature is enabled."}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-2">
                {locale === "ar" ? "واتساب (رقم الهاتف)" : "WhatsApp (phone number)"}
              </label>
              <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
                <Phone className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder={locale === "ar" ? "مثال: 201234567890" : "e.g. 201234567890"}
                  className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                {locale === "ar"
                  ? "الرقم الدولي بدون + (مثال مصر: 20…)."
                  : "International format without + (e.g. Egypt: 20…)."}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-2">
                {locale === "ar" ? "الموقع الإلكتروني" : "Website"}
              </label>
              <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
                <Globe className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="url"
                  value={profileForm.website}
                  onChange={e => setProfileForm({ ...profileForm, website: e.target.value })}
                  className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-2">Twitter</label>
              <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
                <span className="text-sm text-[#94A3B8]">@</span>
                <input
                  type="text"
                  value={profileForm.twitter}
                  onChange={e => setProfileForm({ ...profileForm, twitter: e.target.value })}
                  className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
                />
              </div>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-[#64748B] mb-2">
              {locale === "ar" ? "نبذة عنك" : "Bio"}
            </label>
            <div className="border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors">
              <textarea
                rows={4}
                value={profileForm.bio}
                onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })}
                className="w-full bg-transparent text-sm text-[#0F172A] outline-none resize-none"
              />
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSaveProfile}
            disabled={profileSaving}
            className="flex items-center gap-2 rounded-xl bg-[#8B5CF6] text-white px-6 py-3 text-sm font-bold shadow-lg shadow-[#8B5CF6]/25 hover:bg-[#7C3AED] transition-colors disabled:opacity-70"
          >
            <Save className="w-4 h-4" />
            {profileSaving ? (locale === "ar" ? "جاري الحفظ..." : "Saving...") : profileSaved ? (locale === "ar" ? "تم الحفظ" : "Saved") : (locale === "ar" ? "حفظ التغييرات" : "Save Changes")}
          </motion.button>
        </motion.div>
      )}

      {activeTab === "payment" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
        >
          <h3 className="text-lg font-bold text-[#0F172A] mb-6">
            {locale === "ar" ? "إعدادات الدفع" : "Payment Settings"}
          </h3>

          {/* Commission / Revenue Share - Read-only */}
          <div className="mb-6 rounded-xl bg-gradient-to-br from-[#8B5CF6]/5 to-[#7C3AED]/5 border border-[#8B5CF6]/10 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                <Percent className="w-5 h-5 text-[#8B5CF6]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-[#0F172A]">
                  {locale === "ar" ? "نسبة العمولة" : "Commission Rate"}
                </p>
                <p className="text-xs text-[#64748B]">
                  {locale === "ar"
                    ? `حصتك من إيرادات الدورات: ${revenueShare}% • عمولة المنصة: ${100 - revenueShare}%`
                    : `Your share of course revenue: ${revenueShare}% • Platform fee: ${100 - revenueShare}%`}
                </p>
              </div>
              <span className="text-xl font-extrabold text-[#8B5CF6]">{revenueShare}%</span>
            </div>
            <p className="text-[11px] text-[#94A3B8] mt-2">
              {locale === "ar" ? "يتم تحديد النسبة من قبل إدارة المنصة. للاستفسار تواصل مع الدعم." : "This rate is set by the platform. Contact support for inquiries."}
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-[#64748B] mb-3">
              {locale === "ar" ? "طريقة الصرف" : "Payout Method"}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: "vodafone_cash", labelEn: "Vodafone Cash", labelAr: "فودافون كاش", icon: Wallet },
                { key: "instapay", labelEn: "InstaPay", labelAr: "إنستاباي", icon: CreditCard },
                { key: "bank", labelEn: "Bank Transfer", labelAr: "تحويل بنكي", icon: Shield },
              ].map(method => (
                <button
                  key={method.key}
                  onClick={() => setPayoutMethod(method.key)}
                  className={`flex items-center gap-3 rounded-xl border p-4 transition-all ${
                    payoutMethod === method.key
                      ? "border-[#8B5CF6] bg-[#8B5CF6]/5 ring-1 ring-[#8B5CF6]/20"
                      : "border-[#E2E8F0]/60 hover:border-[#8B5CF6]/20"
                  }`}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    payoutMethod === method.key ? "bg-[#8B5CF6]/10" : "bg-[#F1F5F9]"
                  }`}>
                    <method.icon className={`w-4 h-4 ${payoutMethod === method.key ? "text-[#8B5CF6]" : "text-[#94A3B8]"}`} />
                  </div>
                  <span className={`text-sm font-semibold ${payoutMethod === method.key ? "text-[#8B5CF6]" : "text-[#64748B]"}`}>
                    {"labelEn" in method
                      ? (locale === "ar" ? method.labelAr : method.labelEn)
                      : method.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-[#64748B] mb-2">
              {payoutMethod === "vodafone_cash" ? (locale === "ar" ? "رقم فودافون كاش" : "Vodafone Cash Number") :
               payoutMethod === "instapay" ? (locale === "ar" ? "رقم إنستاباي" : "InstaPay Number") :
               (locale === "ar" ? "رقم الحساب البنكي" : "Bank Account Number")}
            </label>
            <div className="flex items-center gap-2 border border-[#E2E8F0]/60 rounded-xl px-4 py-3 focus-within:border-[#8B5CF6]/40 transition-colors max-w-md">
              <CreditCard className="w-4 h-4 text-[#94A3B8]" />
              <input
                type="text"
                value={payoutEmail}
                onChange={e => setPayoutEmail(e.target.value)}
                placeholder={payoutMethod === "vodafone_cash" ? "01xxxxxxxxx" : payoutMethod === "instapay" ? "01xxxxxxxxx" : "IBAN / Account"}
                className="bg-transparent text-sm text-[#0F172A] outline-none flex-1"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]/60 p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-[#8B5CF6]" />
              <span className="text-sm font-bold text-[#0F172A]">
                {locale === "ar" ? "معلومات الأمان" : "Security Info"}
              </span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {locale === "ar"
                ? "يتم معالجة جميع المدفوعات بشكل آمن. لن نشارك معلوماتك المالية مع أي طرف ثالث."
                : "All payments are processed securely. We never share your financial information with third parties."}
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSavePayment}
            disabled={paymentSaving}
            className="flex items-center gap-2 rounded-xl bg-[#8B5CF6] text-white px-6 py-3 text-sm font-bold shadow-lg shadow-[#8B5CF6]/25 hover:bg-[#7C3AED] transition-colors disabled:opacity-70"
          >
            <Save className="w-4 h-4" />
            {paymentSaving ? (locale === "ar" ? "جاري الحفظ..." : "Saving...") : paymentSaved ? (locale === "ar" ? "تم الحفظ" : "Saved") : (locale === "ar" ? "حفظ إعدادات الدفع" : "Save Payment Settings")}
          </motion.button>
        </motion.div>
      )}

      {activeTab === "notifications" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
        >
          <h3 className="text-lg font-bold text-[#0F172A] mb-6">
            {locale === "ar" ? "تفضيلات الإشعارات" : "Notification Preferences"}
          </h3>

          <div className="space-y-4">
            {[
              { key: "newEnrollment" as const, labelEn: "New Enrollment", labelAr: "تسجيل جديد", descEn: "Get notified when a student enrolls in your course", descAr: "إشعار عند تسجيل طالب جديد في دورتك" },
              { key: "newReview" as const, labelEn: "New Review", labelAr: "تقييم جديد", descEn: "Get notified when a student leaves a review", descAr: "إشعار عند ترك تقييم من طالب" },
              { key: "newMessage" as const, labelEn: "New Message", labelAr: "رسالة جديدة", descEn: "Get notified when you receive a new message", descAr: "إشعار عند استلام رسالة جديدة" },
              { key: "payoutComplete" as const, labelEn: "Payout Complete", labelAr: "اكتمال الدفع", descEn: "Get notified when your payout is processed", descAr: "إشعار عند معالجة الدفع" },
              { key: "weeklyReport" as const, labelEn: "Weekly Report", labelAr: "تقرير أسبوعي", descEn: "Receive a weekly summary of your course performance", descAr: "استلم ملخصاً أسبوعياً لأداء دوراتك" },
              { key: "marketingEmails" as const, labelEn: "Marketing Emails", labelAr: "رسائل تسويقية", descEn: "Receive tips and updates from Anmka Academy", descAr: "نصائح وتحديثات من أكاديمية أنمكا" },
            ].map((item, i) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, x: isRTL ? 10 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.05 }}
                className="flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0]/60 hover:border-[#8B5CF6]/10 transition-colors"
              >
                <div className="flex-1 min-w-0 me-4">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {locale === "ar" ? item.labelAr : item.labelEn}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    {locale === "ar" ? item.descAr : item.descEn}
                  </p>
                </div>
                <button
                  onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key] })}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    notifications[item.key] ? "bg-[#8B5CF6]" : "bg-[#E2E8F0]"
                  }`}
                >
                  <motion.div
                    animate={{ x: notifications[item.key] ? (isRTL ? 0 : 20) : (isRTL ? 20 : 0) }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute top-0.5 start-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
                  />
                </button>
              </motion.div>
            ))}
          </div>

          <div className="mt-6">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={notifSaving}
              onClick={async () => {
                setNotifSaving(true)
                setNotifSaved(false)
                const res = await api.updateInstructorNotificationSettings({
                  email: notifications.newEnrollment || notifications.newReview || notifications.newMessage || notifications.payoutComplete,
                  push: notifications.newMessage,
                  inApp: true,
                })
                setNotifSaving(false)
                if (res.success) setNotifSaved(true)
              }}
              className="flex items-center gap-2 rounded-xl bg-[#8B5CF6] text-white px-6 py-3 text-sm font-bold shadow-lg shadow-[#8B5CF6]/25 hover:bg-[#7C3AED] transition-colors disabled:opacity-70"
            >
              <Save className="w-4 h-4" />
              {notifSaving ? (locale === "ar" ? "جاري الحفظ..." : "Saving...") : notifSaved ? (locale === "ar" ? "تم الحفظ" : "Saved") : (locale === "ar" ? "حفظ التفضيلات" : "Save Preferences")}
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
