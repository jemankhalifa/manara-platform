import {
  Award,
  BookOpen,
  CheckCircle,
  Clock,
  Globe,
  GraduationCap,
  Headphones,
  Heart,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react"

/** Curated icons available in admin pickers (hero cards, service steps, etc.). */
export const LUCIDE_ICON_OPTIONS: Array<{ id: string; label: string; Icon: LucideIcon }> = [
  { id: "graduation-cap", label: "Graduation Cap", Icon: GraduationCap },
  { id: "clock", label: "Clock", Icon: Clock },
  { id: "users", label: "Users", Icon: Users },
  { id: "shield", label: "Shield", Icon: Shield },
  { id: "book-open", label: "Book Open", Icon: BookOpen },
  { id: "award", label: "Award", Icon: Award },
  { id: "sparkles", label: "Sparkles", Icon: Sparkles },
  { id: "zap", label: "Zap", Icon: Zap },
  { id: "headphones", label: "Headphones", Icon: Headphones },
  { id: "check-circle", label: "Check Circle", Icon: CheckCircle },
  { id: "star", label: "Star", Icon: Star },
  { id: "heart", label: "Heart", Icon: Heart },
  { id: "globe", label: "Globe", Icon: Globe },
  { id: "trophy", label: "Trophy", Icon: Trophy },
]

const ICON_MAP: Record<string, LucideIcon> = LUCIDE_ICON_OPTIONS.reduce(
  (acc, { id, Icon }) => {
    acc[id] = Icon
    acc[id.replace(/-/g, "")] = Icon
    return acc
  },
  {} as Record<string, LucideIcon>,
)

export function resolveLucideIcon(name?: string, fallback: LucideIcon = Sparkles): LucideIcon {
  if (!name?.trim()) return fallback
  const key = name.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
  return ICON_MAP[key] ?? fallback
}
