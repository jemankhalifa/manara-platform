"use client"

import { MoreHorizontal, Crown, CheckCircle, Eye, EyeOff, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

interface CourseItem {
  id: string
  title: string
  titleAr: string
  status: string
  featured?: boolean
}

interface CourseActionsMenuProps {
  course: CourseItem
  onToggleFeatured: () => void
  onApprove?: () => void
  onStatusToggle: () => void
  onDelete: () => void
}

export function CourseActionsMenu({
  course,
  onToggleFeatured,
  onApprove,
  onStatusToggle,
  onDelete,
}: CourseActionsMenuProps) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const tr = (ar: string, en: string) => (isAr ? ar : en)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px]">
        <DropdownMenuItem onClick={onToggleFeatured}>
          <Crown className="h-4 w-4 mr-2" />
          {course.featured ? tr("إزالة التمييز", "Remove Featured") : tr("تمييز الدورة", "Feature Course")}
        </DropdownMenuItem>
        {onApprove && (
          <DropdownMenuItem onClick={onApprove}>
            <CheckCircle className="h-4 w-4 mr-2" />
            {tr("الموافقة على الدورة", "Approve Course")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onStatusToggle}>
          {course.status === "published" ? (
            <>
              <EyeOff className="h-4 w-4 mr-2" />
              {tr("إخفاء الدورة", "Hide Course")}
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 mr-2" />
              {tr("نشر الدورة", "Publish Course")}
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDelete} className="text-red-600 focus:text-red-600">
          <Trash2 className="h-4 w-4 mr-2" />
          {tr("حذف الدورة", "Delete Course")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
