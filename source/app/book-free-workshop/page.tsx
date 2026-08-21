"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Award, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/lib/i18n"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import {
  TMCEDU_WORKSHOP_AGES,
  ageLabel,
  saveWorkshopDraft,
} from "@/lib/tmcedu-workshop-booking"
import { WorkshopBookingLayout } from "@/components/tmcedu/workshop-booking/workshop-booking-layout"
import { WorkshopPromoPanel } from "@/components/tmcedu/workshop-booking/workshop-promo-panel"

export default function BookFreeWorkshopPage() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"

  const [name, setName] = useState("")
  const [age, setAge] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !age || !email.trim() || !phone.trim()) return

    setSubmitting(true)
    saveWorkshopDraft({
      name: name.trim(),
      age: Number(age),
      email: email.trim(),
      phone: phone.trim(),
    })
    router.push("/book-free-workshop/schedule")
  }

  return (
    <WorkshopBookingLayout className="py-10 sm:py-14">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="order-2 lg:order-1">
            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#0a1628]/5 sm:p-8">
              <h1
                className="mb-6 text-center text-2xl font-extrabold sm:text-3xl"
                style={{ color: TMCEDU_COLORS.navy }}
              >
                {isAr ? "احجز حصتك المجانية" : "Book your free session"}
              </h1>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? "الاسم" : "Name"}
                    required
                    className="h-12 rounded-xl border-[#e2e8f0] text-base"
                  />
                </div>

                <div>
                  <select
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    required
                    className="h-12 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-base outline-none focus:border-[#21aee6]"
                  >
                    <option value="">{isAr ? "العمر" : "Age"}</option>
                    {TMCEDU_WORKSHOP_AGES.map((a) => (
                      <option key={a} value={String(a)}>
                        {ageLabel(a, isAr)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isAr ? "البريد الإلكتروني" : "Email"}
                    required
                    dir="ltr"
                    className="h-12 rounded-xl border-[#e2e8f0] text-base"
                  />
                </div>

                <div>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={isAr ? "رقم الهاتف" : "Phone number"}
                    required
                    dir="ltr"
                    className="h-12 rounded-xl border-[#e2e8f0] text-base"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-xl text-base font-bold text-white"
                  style={{ backgroundColor: TMCEDU_COLORS.cyan }}
                >
                  {submitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : isAr ? (
                    "اختر الموعد"
                  ) : (
                    "Choose appointment"
                  )}
                </Button>

                <p className="flex items-center justify-center gap-2 text-center text-sm text-[#64748b]">
                  <Award className="h-4 w-4 text-[#f59e0b]" aria-hidden />
                  {isAr
                    ? "موثوق من أكثر من 130,000 ولي أمر حول العالم"
                    : "Trusted by 130,000+ parents worldwide"}
                </p>
              </form>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <WorkshopPromoPanel />
          </div>
        </div>
      </div>
    </WorkshopBookingLayout>
  )
}
