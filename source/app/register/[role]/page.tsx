"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  GraduationCap,
  Eye,
  EyeOff,
  User,
  ArrowRight,
  ArrowLeft,
  School,
  Baby,
  UserCircle,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { api } from "@/hooks/use-api"
import { getDashboardPath } from "@/lib/utils"
import type { UserRole } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { flattenGradeCategories } from "@/lib/grade-categories"
import { normalizeRegistrationConfig, type CustomField } from "@/lib/tenant-theme"
import { getPostAuthLandingPath } from "@/lib/is-physics-code-tenant"
import { isDrMohamedWaleedTenantConfig } from "@/lib/is-drmohamed-waleed-tenant"

const REGISTERABLE_ROLES: UserRole[] = ["student", "parent", "teacher", "instructor"]

const roleConfig: Record<UserRole, { icon: typeof User; labelAr: string; labelEn: string }> = {
  student: { icon: GraduationCap, labelAr: "طالب", labelEn: "Student" },
  parent: { icon: Baby, labelAr: "ولي أمر", labelEn: "Parent" },
  teacher: { icon: School, labelAr: "معلم", labelEn: "Teacher" },
  instructor: { icon: UserCircle, labelAr: "مدرب", labelEn: "Instructor" },
  assistant: { icon: UserCircle, labelAr: "مساعد", labelEn: "Assistant" },
  admin: { icon: User, labelAr: "مسؤول", labelEn: "Admin" },
  super_admin: { icon: User, labelAr: "مسؤول النظام", labelEn: "Super Admin" },
}

function resolveRoleParam(raw: string | undefined): UserRole | null {
  const value = (raw || "").toLowerCase()
  if (value === "assistant") return "instructor"
  if (REGISTERABLE_ROLES.includes(value as UserRole)) return value as UserRole
  return null
}

function RegisterRoleForm() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const role = resolveRoleParam(params.role as string | undefined)
  const { locale, dir, t } = useI18n()
  const { register: registerUser, isLoggedIn, user } = useStore()
  const isRTL = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const registrationEnabled = themeCtx?.config?.registration_enabled !== false
  const regConfig = normalizeRegistrationConfig(themeCtx?.config?.registrationConfig)
  const loginMethod = themeCtx?.config?.loginConfig?.method ?? "both"
  const customFields = (themeCtx?.config?.customFields ?? []) as CustomField[]
  const requiresParentPhone = isDrMohamedWaleedTenantConfig(themeCtx?.config, tenantHost)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [phone, setPhone] = useState("")
  const [childContact, setChildContact] = useState("")
  const [authMethod, setAuthMethod] = useState<"email" | "phone">(
    loginMethod === "phone" ? "phone" : "email",
  )
  const [childLookup, setChildLookup] = useState<{ id: string; name: string; email: string } | null>(null)
  const [gradeId, setGradeId] = useState("")
  const [parentPhone, setParentPhone] = useState("")
  const [gradeOptions, setGradeOptions] = useState<Array<{ id: string; label: string; slug: string }>>([])
  const [customValues, setCustomValues] = useState<Record<string, string>>({})
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [error, setError] = useState("")

  const validRoles = useMemo(
    () => REGISTERABLE_ROLES.filter((r) => regConfig[r as keyof typeof regConfig] === true),
    [regConfig],
  )
  const isValidRole = role ? validRoles.includes(role) : false
  const config = role ? roleConfig[role] : null

  useEffect(() => {
    if (themeCtx?.ready && !registrationEnabled) {
      router.replace("/login")
    }
  }, [themeCtx?.ready, registrationEnabled, router])

  useEffect(() => {
    if (isLoggedIn && user) {
      router.push(getPostAuthLandingPath(user.role, tenantHost, themeCtx?.config) || getDashboardPath(user.role))
    }
  }, [isLoggedIn, user, router, tenantHost, themeCtx?.config])

  useEffect(() => {
    if (loginMethod === "email") setAuthMethod("email")
    else if (loginMethod === "phone") setAuthMethod("phone")
  }, [loginMethod])

  useEffect(() => {
    if (role !== "parent" || !childContact.trim()) {
      setChildLookup(null)
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.lookupStudent(childContact.trim())
        if (res.success && res.data) setChildLookup(res.data)
        else setChildLookup(null)
      } catch {
        setChildLookup(null)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [role, childContact])

  useEffect(() => {
    if (role !== "student") return
    api
      .request<Array<{ id: string; name: string; nameEn?: string | null; slug: string; children?: Array<{ id: string; name: string; nameEn?: string | null; slug: string }> }>>(
        "/settings/categories?service=platform",
      )
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setGradeOptions(flattenGradeCategories(res.data, locale))
        }
      })
      .catch(() => {})
  }, [role, locale])

  const getRedirectPath = (r: UserRole) => {
    const redirectTo = searchParams?.get("redirect")
    if (redirectTo) return redirectTo
    return getPostAuthLandingPath(r, tenantHost, themeCtx?.config) || getDashboardPath(r)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!role) return
    setError("")

    if (!name.trim()) {
      setError(locale === "ar" ? "الاسم مطلوب" : "Name is required")
      return
    }
    if (password.length < 8) {
      setError(locale === "ar" ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل" : "Password must be at least 8 characters")
      return
    }
    if (password !== confirmPassword) {
      setError(locale === "ar" ? "كلمات المرور غير متطابقة" : "Passwords do not match")
      return
    }
    if (!agreed) {
      setError(locale === "ar" ? "يجب الموافقة على الشروط والأحكام" : "You must agree to the terms")
      return
    }
    if ((loginMethod === "email" || authMethod === "email") && loginMethod !== "phone" && !email.trim()) {
      setError(locale === "ar" ? "البريد الإلكتروني مطلوب" : "Email is required")
      return
    }
    if ((loginMethod === "phone" || authMethod === "phone") && loginMethod !== "email" && !phone.trim()) {
      setError(locale === "ar" ? "رقم الهاتف مطلوب" : "Phone number is required")
      return
    }
    if (loginMethod === "both" && authMethod === "email" && !email.trim()) {
      setError(locale === "ar" ? "البريد الإلكتروني مطلوب" : "Email is required")
      return
    }
    if (loginMethod === "both" && authMethod === "phone" && !phone.trim()) {
      setError(locale === "ar" ? "رقم الهاتف مطلوب" : "Phone number is required")
      return
    }

    if (role === "student" && requiresParentPhone && !parentPhone.trim()) {
      setError(locale === "ar" ? "رقم ولي الأمر مطلوب" : "Parent phone number is required")
      return
    }

    for (const field of customFields) {
      if (field.required && !customValues[field.id]?.trim()) {
        setError(
          locale === "ar"
            ? `الحقل "${field.name}" مطلوب`
            : `"${field.name}" is required`,
        )
        return
      }
    }

    const extra: { phone?: string; childContact?: string; grade?: string; parentPhone?: string; cvFile?: File | null } = {}
    if (phone.trim()) extra.phone = phone.trim()
    if (role === "student" && gradeId) extra.grade = gradeId
    if (role === "student" && parentPhone.trim()) extra.parentPhone = parentPhone.trim()
    if (role === "parent" && childContact.trim()) extra.childContact = childContact.trim()
    if ((role === "teacher" || role === "instructor") && cvFile) extra.cvFile = cvFile

    const identifier = loginMethod === "phone" || authMethod === "phone" ? "" : email.trim()
    const success = await registerUser(name.trim(), identifier, password, role, extra)
    if (success) {
      router.push(getRedirectPath(role))
    } else {
      setError(locale === "ar" ? "فشل في إنشاء الحساب" : "Registration failed")
    }
  }

  if (!isValidRole || !role || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-auth)]">
        <div className="text-center text-white">
          <p className="mb-4">{locale === "ar" ? "نوع الحساب غير متاح" : "This account type is not available"}</p>
          <Link href="/register" className="text-primary hover:underline">
            {locale === "ar" ? "العودة للتسجيل" : "Back to register"}
          </Link>
        </div>
      </div>
    )
  }

  const Icon = config.icon
  const showAuthToggle = loginMethod === "both"
  const showEmailField = loginMethod === "email" || (loginMethod === "both" && authMethod === "email")
  const showPhoneField = loginMethod === "phone" || (loginMethod === "both" && authMethod === "phone")

  return (
    <div dir={dir} className="flex min-h-screen items-center justify-center bg-[var(--surface-auth)] p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link href="/register" className="mb-6 inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
          {isRTL ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
          {locale === "ar" ? "العودة" : "Back"}
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/30">
              <Icon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                {locale === "ar" ? `تسجيل ${config.labelAr}` : `Register as ${config.labelEn}`}
              </h1>
              <p className="text-sm text-white/50">
                {locale === "ar" ? "أكمل البيانات لإنشاء حسابك" : "Complete the form to create your account"}
              </p>
            </div>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <Label className="text-sm text-white/70">{t("auth.register.name")}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("auth.register.name")}
                className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
              />
            </div>

            {showAuthToggle && (
              <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => setAuthMethod("email")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium ${authMethod === "email" ? "bg-secondary/30 text-white" : "text-white/50"}`}
                >
                  {locale === "ar" ? "البريد" : "Email"}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMethod("phone")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium ${authMethod === "phone" ? "bg-secondary/30 text-white" : "text-white/50"}`}
                >
                  {locale === "ar" ? "الهاتف" : "Phone"}
                </button>
              </div>
            )}

            {showEmailField && (
              <div>
                <Label className="text-sm text-white/70">{t("auth.register.email")}</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.register.email")}
                  className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
                />
              </div>
            )}

            {showPhoneField && (
              <div>
                <Label className="text-sm text-white/70">{locale === "ar" ? "رقم الهاتف" : "Phone"}</Label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 1XX XXX XXXX"
                  className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
                  dir="ltr"
                />
              </div>
            )}

            {role === "student" && requiresParentPhone && (
              <div>
                <Label className="text-sm text-white/70">
                  {locale === "ar" ? "رقم هاتف ولي الأمر *" : "Parent phone number *"}
                </Label>
                <Input
                  type="tel"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="+20 1XX XXX XXXX"
                  className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
                  dir="ltr"
                />
              </div>
            )}

            {role === "student" && gradeOptions.length > 0 && (
              <div>
                <Label className="text-sm text-white/70">{locale === "ar" ? "الصف الدراسي" : "Grade"}</Label>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value)}
                  className="mt-1 h-11 w-full rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white outline-none"
                >
                  <option value="" className="text-slate-900">
                    {locale === "ar" ? "اختر الصف (اختياري)" : "Select grade (optional)"}
                  </option>
                  {gradeOptions.map((option) => (
                    <option key={option.id} value={option.id} className="text-slate-900">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {role === "parent" && (
              <div>
                <Label className="text-sm text-white/70">
                  {locale === "ar" ? "بريد أو هاتف الطالب (الابن)" : "Student's email or phone"}
                </Label>
                <Input
                  value={childContact}
                  onChange={(e) => setChildContact(e.target.value)}
                  placeholder={locale === "ar" ? "البريد أو الهاتف" : "Email or phone"}
                  className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
                />
                {childLookup && (
                  <p className="mt-1 text-xs text-emerald-400">
                    {locale === "ar" ? `تم العثور على: ${childLookup.name}` : `Found: ${childLookup.name}`}
                  </p>
                )}
              </div>
            )}

            {(role === "teacher" || role === "instructor") && (
              <div>
                <Label className="text-sm text-white/70">
                  {locale === "ar" ? "السيرة الذاتية (اختياري)" : "CV (optional)"}
                </Label>
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  className="mt-1 border-white/10 bg-white/5 text-white file:me-3 file:rounded-md file:border-0 file:bg-secondary/40 file:px-3 file:py-2 file:text-sm file:text-white"
                />
                <p className="mt-1 text-xs text-white/40">
                  {locale === "ar"
                    ? "سيتم مراجعة حسابك قبل التفعيل"
                    : "Your account will be reviewed before activation"}
                </p>
              </div>
            )}

            {customFields.map((field) => (
              <div key={field.id}>
                <Label className="text-sm text-white/70">
                  {field.name}
                  {field.required ? " *" : ""}
                </Label>
                {field.type === "textarea" ? (
                  <textarea
                    value={customValues[field.id] || ""}
                    onChange={(e) => setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    className="mt-1 min-h-[88px] w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none"
                  />
                ) : field.type === "select" ? (
                  <select
                    value={customValues[field.id] || ""}
                    onChange={(e) => setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    className="mt-1 h-11 w-full rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white outline-none"
                  >
                    <option value="" className="text-slate-900">
                      {locale === "ar" ? "اختر..." : "Select..."}
                    </option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt} className="text-slate-900">
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type={field.type === "number" ? "number" : field.type === "email" ? "email" : field.type === "phone" ? "tel" : field.type === "date" ? "date" : "text"}
                    value={customValues[field.id] || ""}
                    onChange={(e) => setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    className="mt-1 h-11 border-white/10 bg-white/5 text-white placeholder:text-white/30"
                  />
                )}
              </div>
            ))}

            <div>
              <Label className="text-sm text-white/70">{t("auth.register.password")}</Label>
              <div className="relative mt-1">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 border-white/10 bg-white/5 pe-10 text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-white/25"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <Label className="text-sm text-white/70">{t("auth.register.confirmPassword")}</Label>
              <div className="relative mt-1">
                <Input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 border-white/10 bg-white/5 pe-10 text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-white/25"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Checkbox
                id="terms"
                checked={agreed}
                onCheckedChange={(c) => setAgreed(c === true)}
                className="border-white/20 data-[state=checked]:bg-secondary"
              />
              <Label htmlFor="terms" className="cursor-pointer text-sm text-white/50">
                {t("auth.register.agree")}{" "}
                <Link href="/terms" className="text-primary hover:underline">
                  {t("auth.register.terms")}
                </Link>
              </Label>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <Button type="submit" className="h-12 w-full bg-gradient-to-r from-secondary to-primary font-semibold text-white">
              {t("auth.register.button")}
              {isRTL ? <ArrowLeft className="ms-2 h-4 w-4" /> : <ArrowRight className="me-2 h-4 w-4" />}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-white/40">
            {t("auth.register.hasAccount")}{" "}
            <Link href="/login" className="text-primary hover:underline">
              {t("auth.register.login")}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}

export default function RegisterRolePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-auth)]">
          <div className="animate-pulse text-white/40">...</div>
        </div>
      }
    >
      <RegisterRoleForm />
    </Suspense>
  )
}
