"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { useStore, type UserRole } from "@/lib/store"
import { getDashboardPath } from "@/lib/utils"
import { DNESAT_COLORS, DNESAT_SITE_NAME } from "@/lib/dnesat"
import { DnesatShell } from "@/components/home/dnesat/dnesat-shell"

export function DnesatRegisterPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const asInstructor = searchParams?.get("role") === "instructor"
  const { register, isLoading } = useStore()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [instructor, setInstructor] = useState(asInstructor)
  const [error, setError] = useState("")

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    const role: UserRole = instructor ? "instructor" : "student"
    const ok = await register(name.trim(), email.trim(), password, role)
    if (ok) {
      router.push(getDashboardPath(role))
    } else {
      setError("Registration failed. Please try again.")
    }
  }

  return (
    <DnesatShell>
      <main className="flex min-h-[70vh] items-center justify-center px-4 py-28">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm sm:p-8"
          style={{ borderColor: DNESAT_COLORS.border }}
        >
          <p className="mb-1 text-xs font-bold uppercase tracking-wider" style={{ color: DNESAT_COLORS.primary }}>
            {DNESAT_SITE_NAME}
          </p>
          <h1 className="mb-6 text-2xl font-extrabold" style={{ color: DNESAT_COLORS.heading }}>
            {instructor ? "Register as Instructor" : "Sign up"}
          </h1>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium">Full name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2"
              style={{ borderColor: DNESAT_COLORS.border }}
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2"
              style={{ borderColor: DNESAT_COLORS.border }}
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium">Password</label>
            <div className="relative">
              <input
                required
                minLength={6}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 pr-10 text-sm outline-none focus:ring-2"
                style={{ borderColor: DNESAT_COLORS.border }}
              />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <label className="mb-5 flex items-center gap-2 text-sm" style={{ color: DNESAT_COLORS.body }}>
            <input type="checkbox" checked={instructor} onChange={(e) => setInstructor(e.target.checked)} />
            Register as Instructor
          </label>
          {error && <p className="mb-3 text-sm" style={{ color: DNESAT_COLORS.accent }}>{error}</p>}
          <button
            type="submit"
            disabled={isLoading}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white disabled:opacity-60"
            style={{ backgroundColor: DNESAT_COLORS.accent }}
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </button>
          <p className="text-center text-sm" style={{ color: DNESAT_COLORS.body }}>
            Already have an account?{" "}
            <Link href="/login" className="font-bold" style={{ color: DNESAT_COLORS.primary }}>
              Sign in
            </Link>
          </p>
        </form>
      </main>
    </DnesatShell>
  )
}
