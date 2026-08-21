"use client"

import Link from "next/link"
import { BookOpen } from "lucide-react"
import { DNESAT_COLORS, DNESAT_PROGRAMS } from "@/lib/dnesat"

type Props = {
  onOpenAuth: (mode: "login" | "register") => void
}

export function DnesatProgramsSection({ onOpenAuth }: Props) {
  return (
    <section className="py-16 sm:py-20" style={{ backgroundColor: DNESAT_COLORS.shade }} id="programs">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p
          className="mb-2 text-xs font-bold uppercase tracking-[0.2em]"
          style={{ color: DNESAT_COLORS.accent }}
        >
          Our Programs
        </p>
        <h2
          className="mb-2 text-3xl font-extrabold sm:text-4xl"
          style={{ color: DNESAT_COLORS.heading }}
        >
          Our Programs
        </h2>
        <p className="mb-10 max-w-2xl" style={{ color: DNESAT_COLORS.body }}>
          Focused courses designed to help you master SAT, EST & ACT
        </p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {DNESAT_PROGRAMS.map((program) => (
            <Link
              key={program.id}
              href={program.href}
              className="group flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm transition-transform hover:scale-[1.03]"
            >
              <span
                className="mb-4 flex h-20 w-20 items-center justify-center rounded-full text-white transition-transform group-hover:scale-105"
                style={{ backgroundColor: DNESAT_COLORS.primary }}
              >
                <BookOpen className="h-8 w-8" />
              </span>
              <h3 className="mb-1 text-lg font-extrabold" style={{ color: DNESAT_COLORS.heading }}>
                {program.name}
              </h3>
              <p className="text-sm" style={{ color: DNESAT_COLORS.body }}>
                {program.tagline}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onOpenAuth("login")}
            className="rounded-full border-2 px-7 py-3 text-sm font-bold transition-transform hover:scale-105"
            style={{ borderColor: DNESAT_COLORS.primary, color: DNESAT_COLORS.primary }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth("register")}
            className="rounded-full px-7 py-3 text-sm font-bold text-white transition-transform hover:scale-105"
            style={{ backgroundColor: DNESAT_COLORS.accent }}
          >
            Register
          </button>
        </div>
      </div>
    </section>
  )
}
