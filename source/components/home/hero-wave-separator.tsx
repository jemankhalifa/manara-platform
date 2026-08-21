"use client"

import type { HeroWaveConfig } from "@/lib/hero-design"

export function HeroWaveSeparator({ wave }: { wave: HeroWaveConfig }) {
  return (
    <div
      className="pointer-events-none absolute bottom-0 left-0 z-20 w-full translate-y-px leading-[0]"
      aria-hidden
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height: `${wave.heightPx}px` }}
      >
        <path fill={wave.fill} d={wave.path} />
      </svg>
    </div>
  )
}
