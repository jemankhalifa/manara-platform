"use client"

import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Crown,
  FileText,
  Globe,
  GraduationCap,
  Headphones,
  Medal,
  PenLine,
  Shield,
  Users,
  type LucideIcon,
} from "lucide-react"

const ICON_MAP: Record<string, LucideIcon> = {
  "graduation-cap": GraduationCap,
  users: Users,
  calendar: Calendar,
  shield: Shield,
  medal: Medal,
  award: Award,
  crown: Crown,
  "file-text": FileText,
  globe: Globe,
  headphones: Headphones,
  "book-open": BookOpen,
  "pen-line": PenLine,
  briefcase: Briefcase,
}

export function SpeakoraIcon({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  const Icon = ICON_MAP[name] || BookOpen
  return <Icon className={className} aria-hidden />
}
