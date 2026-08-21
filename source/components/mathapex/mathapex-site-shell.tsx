"use client"

import type { ReactNode } from "react"
import { mathapexSiteClass } from "@/lib/mathapex-theme"

/** Prevents horizontal page scroll on MathApex routes. */
export function MathapexSiteShell({ children }: { children: ReactNode }) {
  return <div className={mathapexSiteClass}>{children}</div>
}
