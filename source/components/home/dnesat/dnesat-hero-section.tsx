"use client"

import Image from "next/image"
import { Poppins } from "next/font/google"
import {
  DNESAT_HERO_BG,
  DNESAT_HERO_PERSON,
  DNESAT_SITE_NAME,
} from "@/lib/dnesat"
import { DnesatMarquee } from "@/components/home/dnesat/dnesat-marquee"

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
})

type Props = {
  onOpenAuth?: (mode: "login" | "register") => void
}

export function DnesatHeroSection(_props: Props) {
  return (
    <>
      <section className="dnesat-hero relative isolate min-h-[88vh] overflow-hidden">
        <div
          className="absolute inset-0 -z-10 bg-[#0a2a47] bg-cover bg-center bg-no-repeat lg:bg-fixed"
          style={{ backgroundImage: `url(${DNESAT_HERO_BG})` }}
          aria-hidden
        />

        <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col items-center justify-center px-4 pb-28 pt-28 text-center sm:px-6 sm:pb-32 sm:pt-32">
          <p
            className={`${poppins.className} relative z-20 mb-1 text-lg font-medium text-white sm:text-xl md:text-2xl`}
          >
            Welcome to
          </p>

          <h1
            className={`dnesat-hero-title relative z-10 mx-auto max-w-[18ch] text-center text-[clamp(2.75rem,12vw,10rem)] font-semibold leading-[0.95] tracking-tight ${poppins.className}`}
            aria-label={DNESAT_SITE_NAME}
          >
            <span className="block">DNE SAT</span>
            <span className="block">ACADEMY</span>
          </h1>

          <div className="pointer-events-none relative z-20 -mt-[18%] w-[min(59vw,320px)] sm:-mt-[16%] sm:w-[min(39vw,360px)] lg:-mt-[14%] lg:w-[min(25vw,420px)]">
            <Image
              src={DNESAT_HERO_PERSON}
              alt=""
              width={327}
              height={590}
              priority
              className="mx-auto h-auto w-full select-none object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.35)]"
            />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 leading-[0]" aria-hidden>
          <svg
            className="h-[70px] w-full sm:h-[90px] md:h-[110px]"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path fill="#ffffff" d="M500.2,94.7L0,0v100h1000V0L500.2,94.7z" />
          </svg>
        </div>
      </section>

      <div className="bg-white">
        <DnesatMarquee />
      </div>
    </>
  )
}
