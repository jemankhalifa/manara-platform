"use client"

import { useEffect, useState } from "react"
import { isMathapexTenantHost } from "@/lib/mathapex"

/** True when running on mathapex-academy.e.anmka.com (client only). */
export function useMathapexHost(): boolean {
  const [mathapexHost, setMathapexHost] = useState(false)
  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])
  return mathapexHost
}
