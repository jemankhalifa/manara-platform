import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Presentation,
  BookOpen,
  Tag,
  UserPlus,
  Ticket,
  ShoppingBag,
  FileText,
  ClipboardList,
  Library,
  Star,
  Award,
  MessageSquare,
  Bell,
  FileEdit,
  FolderOpen,
  Shield,
  BarChart3,
  Settings,
  QrCode,
  DollarSign,
  ScanLine,
  type LucideIcon,
} from "lucide-react"

export type StaffNavItem = {
  key: string
  permission: string
  path: string
  icon: LucideIcon
  labels: { ar: string; en: string }
  groupKey: string
}

export const staffNavGroupLabels: Record<string, { ar: string; en: string }> = {
  main: { ar: "الرئيسية", en: "Main" },
  attendanceSection: { ar: "الحضور", en: "Attendance" },
  studentsSection: { ar: "الطلاب والمدفوعات", en: "Students & Payments" },
  usersSection: { ar: "المستخدمون والأعضاء", en: "Users & Members" },
  coursesSection: { ar: "المجموعات والتعليم", en: "Courses & Learning" },
  examsSection: { ar: "الاختبارات والتقييم", en: "Exams & Assessment" },
  storeSection: { ar: "المتجر والمدفوعات", en: "Store & Payments" },
  contentSection: { ar: "المحتوى والملفات", en: "Content & Files" },
  qualitySection: { ar: "الجودة والشهادات", en: "Quality & Certificates" },
  communicationSection: { ar: "التواصل والتفاعل", en: "Communication" },
  systemSection: { ar: "النظام والإدارة", en: "System & Admin" },
}

/** Every permission that can appear in staff sidebars */
export const staffNavCatalog: StaffNavItem[] = [
  { key: "admin_dashboard", permission: "admin_dashboard", path: "/admin", icon: LayoutDashboard, labels: { ar: "لوحة التحكم", en: "Dashboard" }, groupKey: "main" },
  { key: "assistant_sessions", permission: "assistant_sessions", path: "/assistant-dashboard", icon: LayoutDashboard, labels: { ar: "الحصص", en: "Sessions" }, groupKey: "main" },
  { key: "assistant_scan", permission: "assistant_scan", path: "/assistant-dashboard/scan", icon: QrCode, labels: { ar: "مسح QR والحضور", en: "Scan QR / Attendance" }, groupKey: "attendanceSection" },
  { key: "assistant_students", permission: "assistant_students", path: "/assistant-dashboard/students", icon: Users, labels: { ar: "طلاب السنتر", en: "Offline Students" }, groupKey: "studentsSection" },
  { key: "assistant_payments", permission: "assistant_payments", path: "/assistant-dashboard/payments", icon: DollarSign, labels: { ar: "تسجيل المدفوعات", en: "Record Payments" }, groupKey: "studentsSection" },
  { key: "admin_users", permission: "admin_users", path: "/admin/users", icon: Users, labels: { ar: "المستخدمون", en: "Users" }, groupKey: "usersSection" },
  { key: "admin_students", permission: "admin_students", path: "/admin/students", icon: GraduationCap, labels: { ar: "الطلاب", en: "Students" }, groupKey: "usersSection" },
  { key: "admin_instructors", permission: "admin_instructors", path: "/admin/instructors", icon: Presentation, labels: { ar: "موافقات المدربين والمدرسين", en: "Instructors & Teachers" }, groupKey: "usersSection" },
  { key: "admin_student_requests", permission: "admin_student_requests", path: "/admin/students/requests", icon: UserPlus, labels: { ar: "طلبات الطلاب", en: "Student Requests" }, groupKey: "usersSection" },
  { key: "admin_parents", permission: "admin_parents", path: "/admin/parents", icon: Users, labels: { ar: "أولياء الأمور", en: "Parents" }, groupKey: "usersSection" },
  { key: "admin_courses", permission: "admin_courses", path: "/admin/courses", icon: BookOpen, labels: { ar: "المجموعات", en: "Courses" }, groupKey: "coursesSection" },
  { key: "admin_categories", permission: "admin_categories", path: "/admin/categories", icon: Tag, labels: { ar: "التصنيفات", en: "Categories" }, groupKey: "coursesSection" },
  { key: "admin_enrollments", permission: "admin_enrollments", path: "/admin/enrollments", icon: UserPlus, labels: { ar: "التسجيلات", en: "Enrollments" }, groupKey: "coursesSection" },
  { key: "admin_lessons", permission: "admin_lessons", path: "/admin/lessons", icon: BookOpen, labels: { ar: "الدروس", en: "Lessons" }, groupKey: "coursesSection" },
  { key: "admin_question_bank", permission: "admin_question_bank", path: "/admin/question-bank", icon: ClipboardList, labels: { ar: "بنك الأسئلة", en: "Question Bank" }, groupKey: "examsSection" },
  { key: "admin_comprehensive_exams", permission: "admin_comprehensive_exams", path: "/admin/comprehensive-exams", icon: GraduationCap, labels: { ar: "امتحانات شاملة", en: "Comprehensive Exams" }, groupKey: "examsSection" },
  { key: "admin_exams", permission: "admin_exams", path: "/admin/exams", icon: FileText, labels: { ar: "الاختبارات", en: "Exams" }, groupKey: "examsSection" },
  { key: "admin_store", permission: "admin_store", path: "/admin/store", icon: ShoppingBag, labels: { ar: "المتجر الإلكتروني", en: "Store" }, groupKey: "storeSection" },
  { key: "admin_store_pos", permission: "admin_store", path: "/admin/store/pos", icon: ScanLine, labels: { ar: "نقطة البيع", en: "Store POS" }, groupKey: "storeSection" },
  { key: "admin_store_orders", permission: "admin_store_orders", path: "/admin/store/orders", icon: ShoppingBag, labels: { ar: "طلبات المتجر", en: "Store Orders" }, groupKey: "storeSection" },
  { key: "admin_coupons", permission: "admin_coupons", path: "/admin/coupons", icon: Ticket, labels: { ar: "الكوبونات", en: "Coupons" }, groupKey: "storeSection" },
  { key: "admin_content_bank", permission: "admin_content_bank", path: "/admin/content-bank", icon: Library, labels: { ar: "بنك المحتوى", en: "Content Bank" }, groupKey: "contentSection" },
  { key: "admin_content", permission: "admin_content", path: "/admin/content", icon: FileEdit, labels: { ar: "المحتوى", en: "Content" }, groupKey: "contentSection" },
  { key: "admin_files", permission: "admin_files", path: "/admin/files", icon: FolderOpen, labels: { ar: "الملفات", en: "Files" }, groupKey: "contentSection" },
  { key: "admin_reviews", permission: "admin_reviews", path: "/admin/reviews", icon: Star, labels: { ar: "مراجعة التقييمات", en: "Reviews" }, groupKey: "qualitySection" },
  { key: "admin_certificates", permission: "admin_certificates", path: "/admin/certificates", icon: Award, labels: { ar: "الشهادات", en: "Certificates" }, groupKey: "qualitySection" },
  { key: "admin_messages", permission: "admin_messages", path: "/admin/messages", icon: MessageSquare, labels: { ar: "الرسائل", en: "Messages" }, groupKey: "communicationSection" },
  { key: "admin_communities", permission: "admin_communities", path: "/admin/communities", icon: UserPlus, labels: { ar: "المجتمعات", en: "Communities" }, groupKey: "communicationSection" },
  { key: "admin_notifications", permission: "admin_notifications", path: "/admin/notifications", icon: Bell, labels: { ar: "الإشعارات", en: "Notifications" }, groupKey: "communicationSection" },
  { key: "admin_roles", permission: "admin_roles", path: "/admin/roles", icon: Shield, labels: { ar: "الأدوار والصلاحيات", en: "Roles & Permissions" }, groupKey: "systemSection" },
  { key: "admin_reports", permission: "admin_reports", path: "/admin/reports", icon: BarChart3, labels: { ar: "التقارير", en: "Reports" }, groupKey: "systemSection" },
  { key: "admin_settings", permission: "admin_settings", path: "/admin/settings", icon: Settings, labels: { ar: "الإعدادات", en: "Settings" }, groupKey: "systemSection" },
]

const groupOrder = [
  "main",
  "attendanceSection",
  "studentsSection",
  "usersSection",
  "coursesSection",
  "examsSection",
  "storeSection",
  "contentSection",
  "qualitySection",
  "communicationSection",
  "systemSection",
]

export function hasStaffPermission(
  permissions: string[] | undefined,
  permission: string,
  role?: string | null
): boolean {
  const normalizedRole = String(role || "").toUpperCase()
  if (normalizedRole === "ADMIN" || normalizedRole === "SUPER_ADMIN") return true
  if (!permissions?.length) return false
  if (permissions.includes("*")) return true
  return permissions.includes(permission)
}

export function getVisibleStaffNav(
  permissions: string[] | undefined,
  role?: string | null
) {
  const isPrivileged =
    String(role || "").toUpperCase() === "ADMIN" ||
    String(role || "").toUpperCase() === "SUPER_ADMIN"

  const visibleItems = isPrivileged
    ? staffNavCatalog
    : staffNavCatalog.filter((item) => hasStaffPermission(permissions, item.permission, role))

  const grouped = new Map<string, typeof visibleItems>()
  for (const item of visibleItems) {
    const list = grouped.get(item.groupKey) ?? []
    list.push(item)
    grouped.set(item.groupKey, list)
  }

  return groupOrder
    .filter((groupKey) => grouped.has(groupKey))
    .map((groupKey) => ({
      titleKey: groupKey,
      items: grouped.get(groupKey)!,
    }))
}

export function getRequiredPermissionForPath(pathname: string): string | null {
  if (pathname === "/assistant-dashboard/store") return null

  const matches = staffNavCatalog
    .filter((item) => {
      if (item.path === "/admin" || item.path === "/assistant-dashboard") {
        return pathname === item.path
      }
      return pathname === item.path || pathname.startsWith(`${item.path}/`)
    })
    .sort((a, b) => b.path.length - a.path.length)

  return matches[0]?.permission ?? null
}

export function getFirstStaffPath(
  permissions: string[] | undefined,
  role?: string | null
): string | null {
  const groups = getVisibleStaffNav(permissions, role)
  return groups[0]?.items[0]?.path ?? null
}
