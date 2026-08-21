"use client"

import { useCallback, useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Handshake, ExternalLink, X } from "lucide-react"
import { CENTARY } from "@/lib/centary-content"
import { cn } from "@/lib/utils"

export type PlatformPartner = {
  id: string
  name: string
  nameAr: string | null
  description: string | null
  descriptionAr: string | null
  imageUrl: string | null
  websiteUrl: string | null
}

function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith("http") || url.startsWith("/")) return url
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3121/api").replace(/\/api\/?$/, "")
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`
}

export function CentaryPartnersSection({ locale }: { locale: "ar" | "en" }) {
  const isAr = locale === "ar"
  const [partners, setPartners] = useState<PlatformPartner[]>([])
  const [selected, setSelected] = useState<PlatformPartner | null>(null)

  useEffect(() => {
    fetch("/api/public/partners")
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data?.data?.partners) {
          setPartners(data.data.partners)
        } else if (data?.partners) {
          setPartners(data.partners)
        }
      })
      .catch(() => {})
  }, [])

  const closeModal = useCallback(() => setSelected(null), [])

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal()
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", onKey)
    }
  }, [selected, closeModal])

  if (partners.length === 0) return null

  return (
    <>
      <section className="py-20 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-14 text-center"
          >
            <span
              className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold"
              style={{ background: "rgba(250,172,10,0.15)", color: CENTARY.colors.gold }}
            >
              <Handshake className="h-4 w-4" />
              {isAr ? "شركاؤنا" : "Our Partners"}
            </span>
            <h2 className="text-3xl font-black sm:text-4xl" style={{ color: CENTARY.colors.navy }}>
              {isAr ? "شركاء النجاح" : "Partners in Success"}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[#072A52]/65">
              {isAr
                ? "جهات ومنظمات نفتخر بالتعاون معها لدعم التعليم في مصر"
                : "Organizations we proudly collaborate with to support education in Egypt"}
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6">
            {partners.map((partner, i) => {
              const name = isAr && partner.nameAr ? partner.nameAr : partner.name
              const img = resolveImageUrl(partner.imageUrl)
              return (
                <motion.button
                  key={partner.id}
                  type="button"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ y: -6, scale: 1.02 }}
                  onClick={() => setSelected(partner)}
                  className="group flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm transition-all hover:border-[#FAAC0A]/40 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAAC0A]"
                >
                  <div className="mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#072A52]/5 transition-transform group-hover:scale-105">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={name} className="h-full w-full object-contain p-2" />
                    ) : (
                      <span className="text-2xl font-black" style={{ color: CENTARY.colors.navy }}>
                        {name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-center text-sm font-bold leading-snug transition-colors group-hover:text-[#FAAC0A]"
                    style={{ color: CENTARY.colors.navy }}
                  >
                    {name}
                  </h3>
                  <span className="mt-2 text-[10px] font-semibold text-[#072A52]/40 group-hover:text-[#FAAC0A]/80">
                    {isAr ? "اضغط للتفاصيل" : "Tap for details"}
                  </span>
                </motion.button>
              )
            })}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={closeModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              dir={isAr ? "rtl" : "ltr"}
            >
              <button
                type="button"
                onClick={closeModal}
                className="absolute top-4 end-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/10 text-[#072A52] hover:bg-black/20 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              {resolveImageUrl(selected.imageUrl) ? (
                <div className="h-40 bg-gradient-to-br from-[#072A52] to-[#0a4480] flex items-center justify-center p-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveImageUrl(selected.imageUrl)!}
                    alt=""
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div
                  className="h-28 flex items-center justify-center"
                  style={{ background: `linear-gradient(135deg, ${CENTARY.colors.navy}, ${CENTARY.colors.navyLight})` }}
                >
                  <Handshake className="h-12 w-12 text-[#FAAC0A]" />
                </div>
              )}

              <div className="p-6 sm:p-8">
                <h3 className="text-2xl font-black mb-3" style={{ color: CENTARY.colors.navy }}>
                  {isAr && selected.nameAr ? selected.nameAr : selected.name}
                </h3>
                <p className="text-sm leading-relaxed text-[#072A52]/70 whitespace-pre-line">
                  {(isAr && selected.descriptionAr ? selected.descriptionAr : selected.description) ||
                    (isAr ? "شريك استراتيجي في منصة Centary." : "A strategic partner of the Centary platform.")}
                </p>
                {selected.websiteUrl && (
                  <a
                    href={selected.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white transition-all hover:scale-105"
                    )}
                    style={{ background: CENTARY.colors.navy }}
                  >
                    {isAr ? "زيارة الموقع" : "Visit website"}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
