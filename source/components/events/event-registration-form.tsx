"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useStore } from "@/lib/store"

export function EventRegistrationForm({
  slug,
  locale = "ar",
  isFree,
  isFull,
  disabled,
  onSuccess,
}: {
  slug: string
  locale?: string
  isFree: boolean
  isFull?: boolean
  disabled?: boolean
  onSuccess?: () => void
}) {
  const isAr = locale === "ar"
  const { showToast, user } = useStore()
  const [name, setName] = useState(user?.name || "")
  const [email, setEmail] = useState(user?.email || "")
  const [phone, setPhone] = useState(user?.phone || "")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (disabled || isFull) return
    setLoading(true)
    try {
      const res = await api.registerForEvent(slug, { name, email, phone })
      if (res?.success === false) throw new Error(res?.message || "Failed")
      showToast(
        isFree
          ? isAr
            ? "تم التسجيل بنجاح"
            : "Registration confirmed"
          : isAr
            ? "تم استلام طلب التسجيل — في انتظار تأكيد الدفع"
            : "Registration received — payment pending confirmation",
        "success"
      )
      onSuccess?.()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : isAr ? "فشل التسجيل" : "Registration failed"
      showToast(msg, "error")
    } finally {
      setLoading(false)
    }
  }

  if (isFull) {
    return (
      <p className="text-red-600 font-medium text-center py-4">
        {isAr ? "الفعالية مكتملة العدد" : "This event is fully booked"}
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-[#0F172A] mb-1">
          {isAr ? "الاسم" : "Name"}
        </label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-[#0F172A] mb-1">
          {isAr ? "البريد الإلكتروني" : "Email"}
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-[#0F172A] mb-1">
          {isAr ? "الهاتف" : "Phone"}
        </label>
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
        />
      </div>
      <Button type="submit" disabled={loading || disabled} className="w-full">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isAr ? (
          "تسجيل"
        ) : (
          "Register"
        )}
      </Button>
    </form>
  )
}
