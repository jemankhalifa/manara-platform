"use client"

import { useCallback, useEffect, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  User,
  Wallet,
} from "lucide-react"
import { api } from "@/lib/api"
import { usePlatformCurrency } from "@/hooks/use-platform-currency"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StudentScanner } from "./student-scanner"

interface Student {
  id: string
  name: string
  email: string
  phone?: string | null
  avatar?: string | null
}

interface Product {
  id: string
  title: string
  titleAr?: string | null
  price: number
  type?: string
  thumbnail?: string | null
  stock?: number | null
}

interface PendingOrder {
  id: string
  total: number
  quantity: number
  createdAt: string
  product?: { id: string; title: string; titleAr?: string | null; price: number }
}

interface PendingPaymentRequest {
  id: string
  amount: number
  createdAt: string
  product?: { id: string; title: string; titleAr?: string | null; price: number }
}

type Tab = "pending" | "sale"

export function StorePosCheckout() {
  const { formatCurrency } = usePlatformCurrency()
  const [student, setStudent] = useState<Student | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>("pending")
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([])
  const [pendingRequests, setPendingRequests] = useState<PendingPaymentRequest[]>([])
  const [pendingLoading, setPendingLoading] = useState(false)

  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("cash")
  const [notes, setNotes] = useState("")
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const loadPending = useCallback(async (studentId: string) => {
    setPendingLoading(true)
    const res = await api.getStudentPendingStoreItems(studentId)
    if (res.success && res.data) {
      const data = res.data as { orders?: PendingOrder[]; paymentRequests?: PendingPaymentRequest[] }
      setPendingOrders(data.orders ?? [])
      setPendingRequests(data.paymentRequests ?? [])
    } else {
      setPendingOrders([])
      setPendingRequests([])
    }
    setPendingLoading(false)
  }, [])

  const loadProducts = useCallback(async () => {
    setProductsLoading(true)
    const res = await api.getStorePosProducts()
    if (res.success && Array.isArray(res.data)) {
      setProducts(res.data as Product[])
    } else {
      setProducts([])
    }
    setProductsLoading(false)
  }, [])

  useEffect(() => {
    if (student) {
      loadPending(student.id)
      loadProducts()
    }
  }, [student, loadPending, loadProducts])

  const handleTokenSubmit = useCallback(async (token: string) => {
    setLookupLoading(true)
    setLookupError(null)
    setSuccessMsg(null)
    const res = await api.lookupStudentByToken(token)
    setLookupLoading(false)
    if (res.success && res.data) {
      const data = res.data as { student: Student }
      setStudent(data.student)
      setActiveTab("pending")
      setCart({})
      setNotes("")
    } else {
      setLookupError(res.message || "كود غير صالح")
    }
  }, [])

  const resetStudent = () => {
    setStudent(null)
    setLookupError(null)
    setSuccessMsg(null)
    setCart({})
    setNotes("")
    setPendingOrders([])
    setPendingRequests([])
  }

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[productId] ?? 0
      const next = Math.max(0, current + delta)
      if (next === 0) {
        const { [productId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [productId]: next }
    })
  }

  const cartItems = Object.entries(cart)
    .map(([productId, quantity]) => {
      const product = products.find((p) => p.id === productId)
      return product ? { product, quantity } : null
    })
    .filter(Boolean) as Array<{ product: Product; quantity: number }>

  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  const handleCheckout = async () => {
    if (!student || cartItems.length === 0) return
    setCheckoutLoading(true)
    setSuccessMsg(null)
    const res = await api.createStorePosCheckout({
      studentId: student.id,
      items: cartItems.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      paymentMethod,
      notes: notes.trim() || undefined,
    })
    setCheckoutLoading(false)
    if (res.success) {
      const data = res.data as { subtotal?: number }
      setSuccessMsg(`تم تسجيل البيع بنجاح — ${formatCurrency(data?.subtotal ?? cartTotal)}`)
      setCart({})
      setNotes("")
      await loadPending(student.id)
      setActiveTab("pending")
    }
  }

  const handleFulfillOrder = async (orderId: string) => {
    setActionId(orderId)
    setSuccessMsg(null)
    const res = await api.fulfillStoreOrder(orderId, { paymentMethod })
    setActionId(null)
    if (res.success && student) {
      setSuccessMsg("تم تأكيد دفع الطلب")
      await loadPending(student.id)
    }
  }

  const handleApproveRequest = async (requestId: string) => {
    setActionId(requestId)
    setSuccessMsg(null)
    const res = await api.approveStorePaymentRequest(requestId)
    setActionId(null)
    if (res.success && student) {
      setSuccessMsg("تمت الموافقة على طلب الدفع")
      await loadPending(student.id)
    }
  }

  const productLabel = (p?: { title: string; titleAr?: string | null }) =>
    p?.titleAr || p?.title || "منتج"

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">نقطة بيع المتجر</h1>
          <p className="text-sm text-slate-500">امسح كود الطالب لتسجيل دفع يدوي أو إتمام طلب معلق</p>
        </div>
        {student && (
          <Button variant="outline" size="sm" onClick={resetStudent} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            طالب جديد
          </Button>
        )}
      </div>

      {!student ? (
        <StudentScanner
          onTokenSubmit={handleTokenSubmit}
          scanning={lookupLoading}
          error={lookupError}
        />
      ) : (
        <>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#072A52]/10">
              <User className="h-6 w-6 text-[#072A52]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-slate-900">{student.name}</p>
              <p className="truncate text-sm text-slate-500">{student.email}</p>
              {student.phone && <p className="text-xs text-slate-400" dir="ltr">{student.phone}</p>}
            </div>
          </div>

          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>
          )}

          <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("pending")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === "pending" ? "bg-[#072A52] text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Wallet className="h-4 w-4" />
              طلبات معلقة
              {(pendingOrders.length + pendingRequests.length) > 0 && (
                <span className="rounded-full bg-[#FAAC0A] px-1.5 text-xs font-bold text-[#072A52]">
                  {pendingOrders.length + pendingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sale")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === "sale" ? "bg-[#072A52] text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              بيع جديد
            </button>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-600">طريقة الدفع:</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "cash" | "transfer")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold"
            >
              <option value="cash">نقدي</option>
              <option value="transfer">تحويل</option>
            </select>
          </div>

          {activeTab === "pending" && (
            <div className="space-y-4">
              {pendingLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#072A52]" />
                </div>
              ) : pendingOrders.length === 0 && pendingRequests.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
                  <ShoppingBag className="mx-auto mb-2 h-8 w-8" />
                  لا توجد طلبات معلقة لهذا الطالب
                </div>
              ) : (
                <>
                  {pendingOrders.map((order) => (
                    <div key={order.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-bold text-slate-900">{productLabel(order.product)}</p>
                        <p className="text-sm text-slate-500">
                          كمية {order.quantity} — {formatCurrency(order.total)}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(order.createdAt).toLocaleDateString("ar-EG")}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleFulfillOrder(order.id)}
                        disabled={actionId === order.id}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        {actionId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "تأكيد الدفع"}
                      </Button>
                    </div>
                  ))}
                  {pendingRequests.map((req) => (
                    <div key={req.id} className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold text-amber-700">طلب موافقة</p>
                        <p className="font-bold text-slate-900">{productLabel(req.product)}</p>
                        <p className="text-sm text-slate-500">{formatCurrency(req.amount)}</p>
                      </div>
                      <Button
                        onClick={() => handleApproveRequest(req.id)}
                        disabled={actionId === req.id}
                        className="bg-[#072A52] hover:bg-[#072A52]/90"
                      >
                        {actionId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "موافقة ودفع"}
                      </Button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {activeTab === "sale" && (
            <div className="space-y-4">
              {productsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#072A52]" />
                </div>
              ) : products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
                  لا توجد منتجات متاحة في المتجر
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {products.map((product) => {
                    const qty = cart[product.id] ?? 0
                    const outOfStock = product.type === "PHYSICAL" && product.stock !== null && product.stock !== undefined && product.stock <= 0
                    return (
                      <div key={product.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="font-bold text-slate-900">{product.titleAr || product.title}</p>
                        <p className="text-sm font-semibold text-[#072A52]">{formatCurrency(product.price)}</p>
                        {product.stock != null && (
                          <p className="text-xs text-slate-400">المخزون: {product.stock}</p>
                        )}
                        {outOfStock ? (
                          <p className="mt-2 flex items-center gap-1 text-xs text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" /> نفد المخزون
                          </p>
                        ) : (
                          <div className="mt-3 flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => updateQty(product.id, -1)}
                              disabled={qty === 0}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center font-bold">{qty}</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => updateQty(product.id, 1)}
                              disabled={product.type === "PHYSICAL" && product.stock != null && qty >= product.stock}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {cartItems.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 font-bold text-slate-900">ملخص البيع</h3>
                  <div className="space-y-2">
                    {cartItems.map(({ product, quantity }) => (
                      <div key={product.id} className="flex justify-between text-sm">
                        <span>{product.titleAr || product.title} × {quantity}</span>
                        <span className="font-semibold">{formatCurrency(product.price * quantity)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 font-bold">
                    <span>الإجمالي</span>
                    <span className="text-[#072A52]">{formatCurrency(cartTotal)}</span>
                  </div>
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ملاحظات (اختياري)"
                    className="mt-3"
                  />
                  <Button
                    onClick={handleCheckout}
                    disabled={checkoutLoading}
                    className="mt-4 w-full bg-[#FAAC0A] font-bold text-[#072A52] hover:bg-[#FAAC0A]/90"
                  >
                    {checkoutLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "تسجيل الدفع"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
