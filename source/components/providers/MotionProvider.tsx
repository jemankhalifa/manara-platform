"use client"

import { LazyMotion } from "framer-motion"

const loadFeatures = () =>
  import("framer-motion").then((mod) => mod.domAnimation)

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict={false}>
      {children}
    </LazyMotion>
  )
}
