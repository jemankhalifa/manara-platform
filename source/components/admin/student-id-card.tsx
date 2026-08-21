"use client"

import { useEffect, useRef } from "react"
import QRCode from "qrcode"
import JsBarcode from "jsbarcode"
import { resolveImageUrl } from "@/lib/utils"

function CompactQr({ value, size = 72 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !value) return
    QRCode.toCanvas(canvasRef.current, value, {
      width: size,
      margin: 1,
      color: { dark: "#072A52", light: "#FFFFFF" },
    }).catch(() => {})
  }, [value, size])

  return <canvas ref={canvasRef} className="rounded bg-white" aria-label="QR Code" />
}

function CompactBarcode({ value, height = 56 }: { value: string; height?: number }) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current || !value) return
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        width: 1.5,
        height,
        displayValue: false,
        margin: 4,
        lineColor: "#072A52",
        background: "#FFFFFF",
      })
    } catch {
      /* invalid barcode value */
    }
  }, [value, height])

  return <svg ref={svgRef} className="max-w-full" aria-label="Barcode" />
}

export type StudentIdCardData = {
  id: string
  name: string
  email: string
  phone?: string | null
  avatar?: string | null
  grade?: string | null
  gradeEn?: string | null
  studentNumber: string
  checkInToken: string
  joinDate?: string | Date | null
  platformName: string
  logo?: string | null
  contactPhone?: string | null
  contactEmail?: string | null
  contactAddress?: string | null
}

function formatJoinDate(value: string | Date | null | undefined, isAr: boolean) {
  if (!value) return "—"
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString(isAr ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function StudentIdCardFront({
  card,
  isAr,
}: {
  card: StudentIdCardData
  isAr: boolean
}) {
  const grade = isAr ? card.grade ?? card.gradeEn : card.gradeEn ?? card.grade

  return (
    <div className="student-id-card-front relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 border-[#072A52] bg-white">
      <div className="bg-[#072A52] px-3 py-2 text-center text-white">
        <div className="flex items-center justify-center gap-2">
          {card.logo ? (
            <img
              src={resolveImageUrl(card.logo, "/company-logo.jpeg")}
              alt=""
              className="h-6 w-6 rounded object-contain bg-white/10"
            />
          ) : null}
          <p className="text-[11px] font-bold tracking-wide">{card.platformName}</p>
        </div>
        <p className="mt-0.5 text-[8px] uppercase tracking-[0.2em] text-[#FAAC0A]">
          {isAr ? "بطاقة طالب" : "Student ID Card"}
        </p>
      </div>

      <div className="flex flex-1 items-center gap-3 px-3 py-2">
        <div className="shrink-0">
          <img
            src={resolveImageUrl(card.avatar, "/user-avatar.png")}
            alt={card.name}
            className="h-16 w-16 rounded-lg border-2 border-[#FAAC0A]/40 object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#072A52]">{card.name}</p>
          <p className="mt-1 text-[10px] font-semibold text-[#FAAC0A]">{card.studentNumber}</p>
          {grade ? (
            <p className="mt-1 text-[9px] text-[#64748B]">
              {isAr ? "الفئة:" : "Category:"} {grade}
            </p>
          ) : null}
          <p className="mt-0.5 truncate text-[8px] text-[#64748B]">{card.email}</p>
          {card.phone ? (
            <p className="truncate text-[8px] text-[#64748B]">{card.phone}</p>
          ) : null}
          <p className="mt-0.5 text-[8px] text-[#94A3B8]">
            {isAr ? "تاريخ الانضمام:" : "Joined:"} {formatJoinDate(card.joinDate, isAr)}
          </p>
        </div>

        <div className="shrink-0">
          <CompactQr value={card.checkInToken} size={72} />
        </div>
      </div>
    </div>
  )
}

export function StudentIdCardBack({
  card,
  isAr,
}: {
  card: StudentIdCardData
  isAr: boolean
}) {
  return (
    <div className="student-id-card-back relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 border-[#072A52] bg-white">
      <div className="bg-[#072A52] px-3 py-2 text-center">
        <p className="text-[10px] font-bold text-white">{card.platformName}</p>
        <p className="text-[8px] text-[#FAAC0A]">{isAr ? "الوجه الخلفي" : "Back Side"}</p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3 py-3">
        <CompactBarcode value={card.checkInToken} height={56} />
        <p className="text-center text-[9px] font-semibold text-[#072A52]">{card.studentNumber}</p>
        <p className="max-w-full truncate text-center font-mono text-[7px] text-[#94A3B8]">
          {card.checkInToken}
        </p>
      </div>

      <div className="border-t border-[#E2E8F0] px-3 py-2 text-center text-[7px] leading-relaxed text-[#64748B]">
        {card.contactPhone ? <p>{card.contactPhone}</p> : null}
        {card.contactEmail ? <p>{card.contactEmail}</p> : null}
        {card.contactAddress ? <p>{card.contactAddress}</p> : null}
        {!card.contactPhone && !card.contactEmail && !card.contactAddress ? (
          <p>{isAr ? "بطاقة تعريف الطالب" : "Official student identification card"}</p>
        ) : null}
      </div>
    </div>
  )
}

export function StudentIdCardPair({
  card,
  isAr,
  preview = false,
}: {
  card: StudentIdCardData
  isAr: boolean
  preview?: boolean
}) {
  return (
    <div className={preview ? "flex flex-col gap-3 sm:flex-row" : "student-id-card-pair"}>
      <div className={preview ? "h-[214px] w-[340px] shrink-0" : "student-id-card-page"}>
        <StudentIdCardFront card={card} isAr={isAr} />
      </div>
      <div className={preview ? "h-[214px] w-[340px] shrink-0" : "student-id-card-page"}>
        <StudentIdCardBack card={card} isAr={isAr} />
      </div>
    </div>
  )
}
