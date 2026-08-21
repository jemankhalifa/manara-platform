"use client"

import Link from "next/link"
import { Shield, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

export function MarketingLanding() {
  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-6 py-16"
      dir="rtl"
      style={{
        background:
          "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 55%), linear-gradient(180deg, #f8fafc 0%, #ffffff 40%, #f1f5f9 100%)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none opacity-[0.35] bg-[linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />

      <div className="relative z-10 max-w-lg w-full text-center space-y-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
          <Shield className="h-8 w-8" aria-hidden />
        </div>
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            مرحباً بك في Medex
          </h1>
          <p className="text-slate-600 text-base leading-relaxed">
            هذه الصفحة للدومين الرئيسي فقط. منصات العملاء تُفتح من روابطها الخاصة (مثل{" "}
            <span className="font-mono text-sm text-slate-800" dir="ltr">
              tenant.e.anmka.com
            </span>
            ).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild className="rounded-xl h-12 text-base bg-indigo-600 hover:bg-indigo-700 shadow-md">
            <Link href="/super-admin" className="gap-2 inline-flex items-center justify-center">
              دخول لوحة المشرف الرئيسي
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <p className="text-xs text-slate-400 pt-4">
          إذا كنت مستخدماً لمنصة تعليمية، استخدم الرابط الذي أرسله لك المسؤول.
        </p>
      </div>
    </div>
  )
}
