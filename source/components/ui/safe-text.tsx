"use client"

import { safeStr } from "@/lib/utils"

/** Renders a value as text, never passing objects to React (prevents "Objects are not valid as React child").
 *  Use for any value that might come from an API (course, student, title, etc.). */
export function SafeText({ children, fallback = "" }: { children: unknown; fallback?: string }) {
  return <>{safeStr(children, fallback)}</>
}
