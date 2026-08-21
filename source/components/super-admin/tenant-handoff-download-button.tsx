"use client"

import { useState } from "react"
import { Download, Loader2 } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"

type TenantHandoffDownloadButtonProps = {
  tenantId: string
  variant?: "default" | "outline"
  size?: "default" | "sm" | "lg"
  className?: string
  label?: string
}

export function TenantHandoffDownloadButton({
  tenantId,
  variant = "outline",
  size = "sm",
  className = "",
  label = "Download handoff package",
}: TenantHandoffDownloadButtonProps) {
  const [exporting, setExporting] = useState(false)
  const [message, setMessage] = useState("")

  const handleExport = async () => {
    setExporting(true)
    setMessage("")
    const res = await api.downloadTenantHandoff(tenantId)
    if (res.success) {
      setMessage("Package downloaded")
      setTimeout(() => setMessage(""), 4000)
    } else {
      setMessage(res.message || "Export failed")
    }
    setExporting(false)
  }

  return (
    <div className="flex flex-col items-stretch gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleExport}
        disabled={exporting}
        className={className}
        title="Full source code + tenant data + uploads (safe for client handoff). Keep this tab open until download finishes."
      >
        {exporting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        {exporting ? "Preparing package…" : label}
      </Button>
      {message && (
        <span
          className={`text-xs px-1 ${
            /fail|error|interrupt|timeout|unauthorized/i.test(message)
              ? "text-red-600"
              : "text-emerald-600"
          }`}
        >
          {message}
        </span>
      )}
    </div>
  )
}
