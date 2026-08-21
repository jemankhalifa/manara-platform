"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { AnimatedPageHero } from "@/components/ui/animated-page-hero"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import {
  formatCurrency as formatMoney,
  pickCurrencyCode,
  resolveCartDisplayCurrency,
  type CurrencyLocale,
} from "@/lib/currency"
import type { PublicManualPaymentMethod } from "@/lib/manual-payment-config"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"

type CartLine = {
  id: string
  title: string
  thumbnail: string
  price: number
  currency?: string | null
  checkoutItem: Record<string, unknown>
}

type GlobalPlan = {
  id: string
  name: string
  price: number
  durationDays?: number
}

type PaymentMethods = {
  stripe?: boolean
  fawaterak?: boolean
  paypal?: boolean
  adminApproval?: boolean
  coupon?: boolean
  goalsTargetsLivePayments?: boolean
  manualPaymentMethods?: PublicManualPaymentMethod[]
}

function CheckoutPageInner() {
  const { locale, dir, t } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const router = useRouter()
  const searchParams = useSearchParams()
  const globalPlanId = searchParams.get("globalPlanId")

  const { isLoggedIn, user, showToast, checkout } = useStore()
  const { currency: platformCurrency, isManaraTenant } = usePlatformCurrency()
  const currencyLocale: CurrencyLocale = locale === "ar" ? "ar" : "en"
  const themeCtx = useThemeConfigOptional()
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const goalsTargetsTenant = isGoalsTargetsTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name,
  )

  const [processing, setProcessing] = useState(false)
  const [couponCode, setCouponCode] = useState("")
  const [paymentMode, setPaymentMode] = useState<"gateway" | "fawaterak" | "admin" | "manual">("gateway")
  const [manualMethod, setManualMethod] = useState<"instapay" | "vodafone_cash" | "bank_transfer">("instapay")
  const [referenceCode, setReferenceCode] = useState("")

  const formatPrice = useCallback(
    (amount: number, itemCurrency?: string | null) =>
      formatMoney(amount, pickCurrencyCode(itemCurrency) ?? platformCurrency, {
        locale: currencyLocale,
        isManara: isManaraTenant,
      }),
    [platformCurrency, currencyLocale, isManaraTenant],
  )

  const { data: paymentMethodsRes } = useApi<PaymentMethods>(() => api.getPaymentMethods())
  const { data: apiCart, loading: cartLoading } = useApi(
    () => (isLoggedIn ? api.getCart() : Promise.resolve({ success: false })),
    { deps: [isLoggedIn], immediate: isLoggedIn },
  )
  const { data: globalPlansList } = useApi<GlobalPlan[]>(
    () =>
      globalPlanId
        ? api.request<GlobalPlan[]>("/subscriptions/global-plans")
        : Promise.resolve({ success: false }),
    { deps: [globalPlanId], immediate: Boolean(globalPlanId && isLoggedIn) },
  )
  const globalPlan = useMemo(
    () => (globalPlanId ? globalPlansList?.find((p) => p.id === globalPlanId) ?? null : null),
    [globalPlanId, globalPlansList],
  )

  useEffect(() => {
    if (!isLoggedIn) {
      const redirect = globalPlanId ? `/checkout?globalPlanId=${globalPlanId}` : "/checkout"
      router.replace(`/login?redirect=${encodeURIComponent(redirect)}`)
    }
  }, [isLoggedIn, router, globalPlanId])

  const cartLines = useMemo((): CartLine[] => {
    if (globalPlanId && globalPlan) {
      return [
        {
          id: globalPlan.id,
          title: globalPlan.name,
          thumbnail: "/course-1.png",
          price: Number(globalPlan.price ?? 0),
          currency: platformCurrency,
          checkoutItem: { type: "GLOBAL_SUBSCRIPTION", globalPlanId: globalPlan.id, quantity: 1 },
        },
      ]
    }

    const cartData = apiCart as {
      items?: Array<{
        id: string
        courseId?: string | null
        chapterId?: string | null
        lessonId?: string | null
        categoryId?: string | null
        productId?: string | null
        quantity?: number
        calculatedPrice?: number | null
        currency?: string | null
        title?: string | null
        course?: { id?: string; title?: string; titleAr?: string; thumbnail?: string; price?: number; currency?: string }
        product?: { id?: string; title?: string; titleAr?: string; thumbnail?: string; price?: number; currency?: string }
        category?: { id?: string; name?: string; slug?: string; currency?: string }
      }>
    } | null

    if (!cartData?.items?.length) return []

    return cartData.items.map((item) => {
      const course = item.course
      const product = item.product
      const category = item.category
      const title =
        item.title ||
        (isAr ? course?.titleAr || course?.title : course?.title) ||
        product?.title ||
        category?.name ||
        (isAr ? "عنصر" : "Item")
      const thumbnail = course?.thumbnail || product?.thumbnail || "/course-1.png"
      const price = Number(item.calculatedPrice ?? course?.price ?? product?.price ?? 0)
      const checkoutItem: Record<string, unknown> = { quantity: item.quantity ?? 1 }
      if (item.courseId) checkoutItem.courseId = item.courseId
      if (item.chapterId) checkoutItem.chapterId = item.chapterId
      if (item.lessonId) checkoutItem.lessonId = item.lessonId
      if (item.categoryId) checkoutItem.categoryId = item.categoryId
      if (item.productId) checkoutItem.productId = item.productId
      return {
        id: item.id,
        title: String(title),
        thumbnail,
        price,
        currency: pickCurrencyCode(item.currency, course?.currency, product?.currency, category?.currency),
        checkoutItem,
      }
    })
  }, [apiCart, globalPlan, globalPlanId, isAr, platformCurrency])

  const subtotal = cartLines.reduce((sum, line) => sum + line.price, 0)
  const summaryCurrency = useMemo(
    () => resolveCartDisplayCurrency(cartLines, platformCurrency),
    [cartLines, platformCurrency],
  )

  const paymentMethods = paymentMethodsRes ?? {}
  const manualMethods = paymentMethods.manualPaymentMethods ?? []
  const preferFawaterak = paymentMethods.fawaterak === true && !paymentMethods.goalsTargetsLivePayments
  const showAdminApproval = paymentMethods.adminApproval !== false
  const showGateway = paymentMethods.stripe !== false || paymentMethods.paypal === true

  useEffect(() => {
    if (goalsTargetsTenant || manualMethods.length > 0) {
      setPaymentMode(manualMethods.length > 0 ? "manual" : "admin")
      return
    }
    if (preferFawaterak) setPaymentMode("fawaterak")
    else if (showGateway) setPaymentMode("gateway")
    else if (showAdminApproval) setPaymentMode("admin")
  }, [goalsTargetsTenant, manualMethods.length, preferFawaterak, showGateway, showAdminApproval])

  const handleCheckout = async () => {
    if (cartLines.length === 0) {
      showToast(isAr ? "السلة فارغة" : "Your cart is empty", "error")
      router.push("/cart")
      return
    }

    const items = cartLines.map((line) => line.checkoutItem)
    setProcessing(true)
    try {
      if (paymentMode === "admin") {
        const res = await api.createPaymentRequest(
          items as Array<{ courseId?: string; productId?: string; globalPlanId?: string }>,
        )
        if (res.success) {
          showToast(
            isAr ? "تم إرسال طلب الدفع — سيتم المراجعة قريباً" : "Payment request sent — pending review",
            "success",
          )
          router.push("/dashboard/purchases")
          return
        }
        showToast(res.message || (isAr ? "فشل إرسال الطلب" : "Failed to submit request"), "error")
        return
      }

      if (paymentMode === "manual") {
        const res = await api.request("/payments/payment-request", {
          method: "POST",
          body: {
            items,
            paymentMethod: manualMethod,
            referenceCode: referenceCode.trim() || undefined,
          },
        })
        if (res.success) {
          showToast(
            isAr ? "تم إرسال طلب الدفع اليدوي" : "Manual payment request submitted",
            "success",
          )
          router.push("/dashboard/purchases")
          return
        }
        showToast(res.message || (isAr ? "فشل إرسال الطلب" : "Failed to submit request"), "error")
        return
      }

      if (paymentMode === "fawaterak") {
        const res = await api.createFawaterakSession(items, couponCode.trim() || undefined)
        const url = (res.data as { url?: string } | undefined)?.url
        if (res.success && url) {
          window.location.href = url
          return
        }
        showToast(res.message || (isAr ? "تعذر بدء الدفع" : "Could not start payment"), "error")
        return
      }

      const ok = await checkout(items as Parameters<typeof checkout>[0], undefined)
      if (!ok) {
        const res = await api.createCheckoutSession(items, couponCode.trim() || undefined)
        const url = (res.data as { url?: string } | undefined)?.url
        if (res.success && url) {
          window.location.href = url
          return
        }
        showToast(res.message || (isAr ? "تعذر إتمام الدفع" : "Checkout failed"), "error")
      }
    } catch {
      showToast(isAr ? "حدث خطأ أثناء الدفع" : "Payment error", "error")
    } finally {
      setProcessing(false)
    }
  }

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const loading = cartLoading || (Boolean(globalPlanId) && !globalPlan && isLoggedIn)

  if (!isLoggedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div dir={dir} className="min-h-screen bg-gray-50">
      <Navbar />
      <AnimatedPageHero
        badge={isAr ? "الدفع" : "Payment"}
        title={t("checkout.title")}
        subtitle={isAr ? "راجع طلبك واختر طريقة الدفع" : "Review your order and choose a payment method"}
        compact
        dark
      />

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 pb-24 sm:pb-10">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-medex-red" />
          </div>
        ) : cartLines.length === 0 ? (
          <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-medex-dark">
              {isAr ? "لا توجد عناصر للدفع" : "Nothing to checkout"}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {isAr ? "أضف دورات أو منتجات إلى السلة أولاً." : "Add courses or products to your cart first."}
            </p>
            <Link href="/cart" className="mt-6 inline-block">
              <Button className="rounded-xl bg-medex-red text-white hover:bg-medex-red-dark">
                {isAr ? "الذهاب للسلة" : "Go to cart"}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-gray-200 bg-white p-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-medex-dark">
                  <ShieldCheck className="h-5 w-5 text-medex-red" />
                  {t("checkout.paymentMethod")}
                </h2>
                <div className="space-y-3">
                  {showGateway && !goalsTargetsTenant && (
                    <button
                      type="button"
                      onClick={() => setPaymentMode("gateway")}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-start transition-colors ${
                        paymentMode === "gateway" ? "border-medex-red bg-red-50/50" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <CreditCard className="mt-0.5 h-5 w-5 text-medex-red" />
                      <div>
                        <p className="font-semibold text-medex-dark">
                          {isAr ? "الدفع الإلكتروني" : "Online payment"}
                        </p>
                        <p className="text-sm text-gray-500">
                          {isAr ? "بطاقة ائتمان / باي بال" : "Credit card / PayPal"}
                        </p>
                      </div>
                    </button>
                  )}
                  {preferFawaterak && (
                    <button
                      type="button"
                      onClick={() => setPaymentMode("fawaterak")}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-start transition-colors ${
                        paymentMode === "fawaterak" ? "border-medex-red bg-red-50/50" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <CreditCard className="mt-0.5 h-5 w-5 text-medex-red" />
                      <div>
                        <p className="font-semibold text-medex-dark">Fawaterak</p>
                        <p className="text-sm text-gray-500">
                          {isAr ? "بوابة دفع محلية" : "Local payment gateway"}
                        </p>
                      </div>
                    </button>
                  )}
                  {showAdminApproval && (
                    <button
                      type="button"
                      onClick={() => setPaymentMode("admin")}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-start transition-colors ${
                        paymentMode === "admin" ? "border-medex-red bg-red-50/50" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <UserCheck className="mt-0.5 h-5 w-5 text-medex-red" />
                      <div>
                        <p className="font-semibold text-medex-dark">
                          {isAr ? "طلب موافقة الإدارة" : "Admin approval request"}
                        </p>
                        <p className="text-sm text-gray-500">
                          {isAr ? "يُراجع الطلب قبل التفعيل" : "Reviewed before activation"}
                        </p>
                      </div>
                    </button>
                  )}
                  {manualMethods.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentMode("manual")}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-start transition-colors ${
                        paymentMode === "manual" ? "border-medex-red bg-red-50/50" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <Banknote className="mt-0.5 h-5 w-5 text-medex-red" />
                      <div>
                        <p className="font-semibold text-medex-dark">
                          {isAr ? "الدفع اليدوي" : "Manual payment"}
                        </p>
                        <p className="text-sm text-gray-500">
                          {isAr ? "إنستاباي / فودافون كاش / تحويل بنكي" : "InstaPay / Vodafone Cash / Bank transfer"}
                        </p>
                      </div>
                    </button>
                  )}
                </div>

                {paymentMode === "manual" && manualMethods.length > 0 && (
                  <div className="mt-5 space-y-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
                    <div className="space-y-2">
                      <Label>{isAr ? "طريقة التحويل" : "Transfer method"}</Label>
                      <select
                        value={manualMethod}
                        onChange={(e) => setManualMethod(e.target.value as typeof manualMethod)}
                        className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm"
                      >
                        {manualMethods.map((m) => (
                          <option key={m.key} value={m.key}>
                            {m.key === "instapay"
                              ? "InstaPay"
                              : m.key === "vodafone_cash"
                                ? isAr
                                  ? "فودافون كاش"
                                  : "Vodafone Cash"
                                : isAr
                                  ? "تحويل بنكي"
                                  : "Bank transfer"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>{isAr ? "رقم العملية / المرجع" : "Transaction reference"}</Label>
                      <Input
                        value={referenceCode}
                        onChange={(e) => setReferenceCode(e.target.value)}
                        placeholder={isAr ? "أدخل رقم التحويل" : "Enter transfer reference"}
                      />
                    </div>
                    {manualMethods
                      .filter((m) => m.key === manualMethod)
                      .map((m) => (
                        <div key={m.key} className="space-y-2 text-sm text-gray-600">
                          {m.instapayAccounts?.map((acc, i) => (
                            <p key={`ip-${i}`}>
                              InstaPay: <strong dir="ltr">{acc.account}</strong>
                              {acc.label ? ` — ${acc.label}` : ""}
                            </p>
                          ))}
                          {m.vodafoneNumbers?.map((acc, i) => (
                            <p key={`vf-${i}`}>
                              Vodafone: <strong dir="ltr">{acc.number}</strong>
                              {acc.label ? ` — ${acc.label}` : ""}
                            </p>
                          ))}
                          {m.bankAccounts?.map((acc, i) => (
                            <div key={`bk-${i}`} className="space-y-1">
                              <p>
                                {acc.bankName} — {acc.accountName}
                              </p>
                              <p dir="ltr">{acc.iban}</p>
                              {acc.instructions ? <p>{acc.instructions}</p> : null}
                            </div>
                          ))}
                        </div>
                      ))}
                  </div>
                )}

                {paymentMethods.coupon !== false && paymentMode !== "admin" && (
                  <div className="mt-5 space-y-2">
                    <Label>{isAr ? "كود الخصم (اختياري)" : "Coupon code (optional)"}</Label>
                    <Input
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder={isAr ? "أدخل الكود" : "Enter code"}
                    />
                  </div>
                )}
              </div>

              {user && (
                <div className="rounded-2xl border border-gray-200 bg-white p-6">
                  <h3 className="mb-3 font-bold text-medex-dark">{t("checkout.personalInfo")}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 text-sm">
                    <div>
                      <p className="text-gray-500">{t("checkout.name")}</p>
                      <p className="font-semibold text-medex-dark">{user.name}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">{t("checkout.email")}</p>
                      <p className="font-semibold text-medex-dark">{user.email || "—"}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-2xl border border-gray-200 bg-white">
                <div className="border-b bg-gray-50 px-6 py-4">
                  <h2 className="text-lg font-bold text-medex-dark">{t("checkout.orderSummary")}</h2>
                </div>
                <div className="space-y-4 p-6">
                  {cartLines.map((line) => (
                    <div key={line.id} className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                        <Image src={line.thumbnail} alt="" fill unoptimized className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-medex-dark">{line.title}</p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-medex-dark">
                        {formatPrice(line.price, line.currency)}
                      </span>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">{t("checkout.subtotal")}</span>
                    <span className="font-semibold text-medex-dark">
                      {formatPrice(subtotal, summaryCurrency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-medex-dark">{t("checkout.total")}</span>
                    <span className="text-2xl font-extrabold text-medex-dark">
                      {formatPrice(subtotal, summaryCurrency)}
                    </span>
                  </div>
                  <Button
                    onClick={handleCheckout}
                    disabled={processing}
                    className="group h-12 w-full gap-2 rounded-xl bg-medex-red text-base font-bold text-white hover:bg-medex-red-dark"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("checkout.processing")}
                      </>
                    ) : (
                      <>
                        {paymentMode === "admin" || paymentMode === "manual"
                          ? isAr
                            ? "إرسال طلب الدفع"
                            : "Submit payment request"
                          : t("checkout.placeOrder")}
                        <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:rtl:-translate-x-0.5" />
                      </>
                    )}
                  </Button>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{isAr ? "دفع آمن ومشفّر" : "Secure encrypted payment"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </div>
      }
    >
      <CheckoutPageInner />
    </Suspense>
  )
}
