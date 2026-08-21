import {
  LayoutDashboard,
  BookOpen,
  Users,
  ClipboardList,
  FileText,
  GraduationCap,
  DollarSign,
  Wallet,
  Star,
  BarChart3,
  MessageSquare,
  MessageCircle,
  Settings,
  School,
  Calendar,
  UserCheck,
  ClipboardCheck,
  FileBarChart,
  ListChecks,
} from "lucide-react"
import type { TenantFeatureKey } from "@/lib/tenant-theme"

export type EducatorNavItem = {
  key: string
  labelEn: string
  labelAr: string
  path: string
  icon: typeof LayoutDashboard
  feature?: TenantFeatureKey
  mathapexOnly?: boolean
}

export function getEducatorSidebarItems(basePath: "/instructor-dashboard" | "/teacher-dashboard"): EducatorNavItem[] {
  return [
    { key: "dashboard", labelEn: "Dashboard", labelAr: "لوحة التحكم", path: basePath, icon: LayoutDashboard },
    { key: "courses", labelEn: "My Courses", labelAr: "دوراتي", path: `${basePath}/courses`, icon: BookOpen },
    { key: "classes", labelEn: "Classes", labelAr: "الصفوف", path: `${basePath}/classes`, icon: School, feature: "classes" },
    { key: "students", labelEn: "Students", labelAr: "الطلاب", path: `${basePath}/students`, icon: Users },
    { key: "question-bank", labelEn: "Question Bank", labelAr: "بنك الأسئلة", path: `${basePath}/question-bank`, icon: ClipboardList },
    { key: "quizzes", labelEn: "Quizzes / Homework", labelAr: "الواجبات / الاختبارات القصيرة", path: `${basePath}/quizzes`, icon: ListChecks, mathapexOnly: true },
    { key: "comprehensive-exams", labelEn: "Comprehensive Exams", labelAr: "امتحانات شاملة", path: `${basePath}/comprehensive-exams`, icon: GraduationCap },
    { key: "tests", labelEn: "Tests", labelAr: "الاختبارات", path: `${basePath}/tests`, icon: FileText, mathapexOnly: true },
    { key: "assignments", labelEn: "Assignments", labelAr: "الواجبات", path: `${basePath}/assignments`, icon: FileText, feature: "assignments" },
    { key: "student-results", labelEn: "Student Results", labelAr: "نتائج الطلاب", path: `${basePath}/student-results`, icon: FileBarChart },
    { key: "gamification-settings", labelEn: "Points Settings", labelAr: "إعدادات النقاط", path: `${basePath}/gamification/settings`, icon: Settings, mathapexOnly: true },
    { key: "schedule", labelEn: "Schedule", labelAr: "الجدول", path: `${basePath}/schedule`, icon: Calendar, feature: "schedule" },
    { key: "attendance", labelEn: "Attendance", labelAr: "الحضور", path: `${basePath}/attendance`, icon: UserCheck, feature: "attendance" },
    { key: "evaluations", labelEn: "Evaluations", labelAr: "التقييمات", path: `${basePath}/evaluations`, icon: ClipboardCheck, feature: "student_evaluations" },
    { key: "revenue", labelEn: "Revenue", labelAr: "الإيرادات", path: `${basePath}/revenue`, icon: DollarSign },
    { key: "wallet", labelEn: "Wallet", labelAr: "المحفظة", path: `${basePath}/wallet`, icon: Wallet },
    { key: "reviews", labelEn: "Reviews", labelAr: "التقييمات", path: `${basePath}/reviews`, icon: Star },
    { key: "analytics", labelEn: "Analytics", labelAr: "التحليلات", path: `${basePath}/analytics`, icon: BarChart3 },
    { key: "reports", labelEn: "Reports", labelAr: "التقارير", path: `${basePath}/reports`, icon: FileBarChart, feature: "performance_reports" },
    { key: "messages", labelEn: "Messages", labelAr: "الرسائل", path: `${basePath}/messages`, icon: MessageSquare },
    { key: "communities", labelEn: "Communities", labelAr: "الكوميونتي", path: `${basePath}/communities`, icon: MessageCircle },
    { key: "settings", labelEn: "Settings", labelAr: "الإعدادات", path: `${basePath}/settings`, icon: Settings },
  ]
}

export function filterEducatorNavItems(
  items: EducatorNavItem[],
  opts: {
    chatEnabled: boolean
    isFeatureEnabled: (key: TenantFeatureKey) => boolean
    mathapexTenant?: boolean
  },
) {
  return items.filter((item) => {
    if (!opts.chatEnabled && (item.key === "messages" || item.key === "communities")) return false
    if (item.feature && !opts.isFeatureEnabled(item.feature)) return false
    if (item.mathapexOnly && !opts.mathapexTenant) return false
    return true
  })
}
