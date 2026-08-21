"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Lightweight IntersectionObserver hook — triggers once and sticks.
 * Used for pure-CSS reveal animations (no framer-motion overhead).
 */
export function useInViewCSS(margin = "-80px"): [React.RefObject<HTMLElement | null>, boolean] {
  const ref = useRef<HTMLElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: margin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [margin, visible])

  return [ref, visible]
}
