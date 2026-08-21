"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2, X } from "lucide-react"
import { useStore } from "@/lib/store"
import { getDashboardPath } from "@/lib/utils"
import { DNESAT_COLORS, DNESAT_SITE_NAME } from "@/lib/dnesat"

type Mode = "login" | "register" | "instructor"

type Props = {
  open: boolean
  mode: Mode
  onClose: () => void
  onModeChange: (mode: Mode) => void
}

export function DnesatAuthModal({ open, mode, onClose, onModeChange }: Props) {
  const router = useRouter()
  const { login, register, isLoading, isLoggedIn, user } = useStore()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!open) return
    setError("")
    setPassword("")
  }, [open, mode])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  const isRegister = mode === "register" || mode === "instructor"
  const title = mode === "login" ? "Sign in" : mode === "instructor" ? "Register as Instructor" : "Sign up"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (mode === "login") {
      const u = await login(email.trim(), password)
      if (u) {
        if (remember) {
          try {
            localStorage.setItem("dnesat_remember", "1")
          } catch {}
        }
        onClose()
        router.push(getDashboardPath(u.role))
      } else {
        setError("Invalid email or password")
      }
      return
    }
    const role = mode === "instructor" ? "instructor" : "student"
    const ok = await register(name.trim(), email.trim(), password, role)
    if (ok) {
      onClose()
      router.push(getDashboardPath(role))
    } else {
      setError("Registration failed. Please try again.")
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/50 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dnesat-auth-title"
      >
        <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: DNESAT_COLORS.border }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: DNESAT_COLORS.primary }}>
              {DNESAT_SITE_NAME}
            </p>
            <h2 id="dnesat-auth-title" className="text-xl font-extrabold" style={{ color: DNESAT_COLORS.heading }}>
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b" style={{ borderColor: DNESAT_COLORS.border }}>
          {(["login", "register"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onModeChange(tab)}
              className="flex-1 py-3 text-sm font-bold transition-colors"
              style={{
                color: mode === tab || (tab === "register" && mode === "instructor") ? DNESAT_COLORS.accent : DNESAT_COLORS.body,
                borderBottom: mode === tab || (tab === "register" && mode === "instructor") ? `2px solid ${DNESAT_COLORS.accent}` : "2px solid transparent",
              }}
            >
              {tab === "login" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {isRegister && (
            <div>
              <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>
                Full name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2"
                style={{ borderColor: DNESAT_COLORS.border }}
                placeholder="Your name"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>
              Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2"
              style={{ borderColor: DNESAT_COLORS.border }}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>
              Password
            </label>
            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 pr-10 text-sm outline-none focus:ring-2"
                style={{ borderColor: DNESAT_COLORS.border }}
                placeholder="••••••••"
                minLength={6}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2" style={{ color: DNESAT_COLORS.body }}>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <Link href="/forgot-password" className="font-medium" style={{ color: DNESAT_COLORS.primary }} onClick={onClose}>
                Lost your password?
              </Link>
            </div>
          )}

          {mode === "register" && (
            <button
              type="button"
              onClick={() => onModeChange("instructor")}
              className="text-sm font-semibold underline"
              style={{ color: DNESAT_COLORS.primary }}
            >
              Register as Instructor
            </button>
          )}

          {error && <p className="text-sm font-medium" style={{ color: DNESAT_COLORS.accent }}>{error}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
            style={{ backgroundColor: DNESAT_COLORS.accent }}
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Sign in" : "Create account"}
          </button>

          <p className="text-center text-sm" style={{ color: DNESAT_COLORS.body }}>
            {mode === "login" ? (
              <>
                Don’t have an account?{" "}
                <button type="button" className="font-bold" style={{ color: DNESAT_COLORS.primary }} onClick={() => onModeChange("register")}>
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" className="font-bold" style={{ color: DNESAT_COLORS.primary }} onClick={() => onModeChange("login")}>
                  Sign in
                </button>
              </>
            )}
          </p>

          {isLoggedIn && user && (
            <p className="text-center text-xs" style={{ color: DNESAT_COLORS.body }}>
              Signed in as {user.name}
            </p>
          )}
        </form>
      </div>
    </div>
  )
}
