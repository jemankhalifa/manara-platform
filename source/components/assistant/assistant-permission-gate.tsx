"use client"

import Link from "next/link"
import { ShieldAlert } from "lucide-react"
import { useStore } from "@/lib/store"
import { getFirstAssistantPath, hasAssistantPermission } from "@/lib/assistant-nav"
import { Button } from "@/components/ui/button"

export function AssistantPermissionGate({
  permission,
  children,
}: {
  permission: string
  children: React.ReactNode
}) {
  const { user } = useStore()
  const allowed = hasAssistantPermission(user?.permissions, permission, user?.role)
  const fallback = getFirstAssistantPath(user?.permissions, user?.role)

  if (allowed) return <>{children}</>

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <ShieldAlert className="mb-4 h-12 w-12 text-amber-500" />
      <h2 className="text-lg font-bold text-slate-900">لا تملك صلاحية الوصول</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        تواصل مع الإدارة لتفعيل هذه الصلاحية من لوحة الأدوار والصلاحيات.
      </p>
      {fallback && (
        <Link href={fallback} className="mt-6">
          <Button>العودة للوحة المساعد</Button>
        </Link>
      )}
    </div>
  )
}
