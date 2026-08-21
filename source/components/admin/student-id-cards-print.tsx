"use client"

import { StudentIdCardFront, StudentIdCardBack, type StudentIdCardData } from "./student-id-card"

export function StudentIdCardsPrintArea({
  cards,
  isAr,
}: {
  cards: StudentIdCardData[]
  isAr: boolean
}) {
  if (!cards.length) return null

  return (
    <div className="hidden print:block">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .print-student-ids, .print-student-ids * { visibility: visible !important; }
          .print-student-ids {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
          }
          .student-id-print-page {
            width: 85.6mm;
            height: 53.98mm;
            page-break-after: always;
            break-after: page;
            overflow: hidden;
            box-sizing: border-box;
            padding: 0;
            margin: 0 auto;
          }
          .student-id-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          @page {
            size: 85.6mm 53.98mm;
            margin: 0;
          }
        }
      `}</style>
      <div className="print-student-ids">
        {cards.map((card) => (
          <div key={`${card.id}-print`}>
            <div className="student-id-print-page">
              <StudentIdCardFront card={card} isAr={isAr} />
            </div>
            <div className="student-id-print-page">
              <StudentIdCardBack card={card} isAr={isAr} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
