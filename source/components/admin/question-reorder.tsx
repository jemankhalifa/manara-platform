"use client"

import { Reorder, useDragControls } from "framer-motion"
import { GripVertical } from "lucide-react"
import type { ReactNode } from "react"

/** Drag handle bound to a specific Reorder item's drag controls. */
export function BoundQuestionDragHandle({
  dragControls,
  isAr = false,
}: {
  dragControls: ReturnType<typeof useDragControls>
  isAr?: boolean
}) {
  return (
    <button
      type="button"
      draggable={false}
      className="shrink-0 rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#64748B] cursor-grab active:cursor-grabbing touch-none"
      aria-label={isAr ? "اسحب لإعادة الترتيب" : "Drag to reorder"}
      onDragStart={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
      onPointerDown={(e) => {
        // Keep HTML5 row-drag from fighting reorder handle
        e.stopPropagation()
        e.preventDefault()
        dragControls.start(e)
      }}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  )
}

export function ReorderableQuestionItem({
  value,
  children,
  className,
}: {
  value: string
  children: (dragControls: ReturnType<typeof useDragControls>) => ReactNode
  className?: string
}) {
  const dragControls = useDragControls()
  return (
    <Reorder.Item value={value} dragListener={false} dragControls={dragControls} className={className}>
      {children(dragControls)}
    </Reorder.Item>
  )
}

export function ReorderableQuestionList({
  values,
  onReorder,
  children,
  className,
  disabled,
}: {
  values: string[]
  onReorder: (next: string[]) => void
  children: ReactNode
  className?: string
  disabled?: boolean
}) {
  if (disabled || values.length < 2) {
    return <div className={className}>{children}</div>
  }
  return (
    <Reorder.Group axis="y" values={values} onReorder={onReorder} className={className}>
      {children}
    </Reorder.Group>
  )
}
