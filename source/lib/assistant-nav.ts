import type { LucideIcon } from "lucide-react"
import {
  getFirstStaffPath,
  getRequiredPermissionForPath,
  getVisibleStaffNav,
  hasStaffPermission,
  staffNavGroupLabels,
} from "./staff-permission-nav"

export type AssistantNavItem = {
  key: string
  path: string
  permission: string
  icon: LucideIcon
  labels: { ar: string; en: string }
}

export type AssistantNavGroup = {
  titleKey: string
  items: AssistantNavItem[]
}

export const assistantLabels = staffNavGroupLabels

export function hasAssistantPermission(
  permissions: string[] | undefined,
  permission: string,
  role?: string | null
): boolean {
  return hasStaffPermission(permissions, permission, role)
}

export function getVisibleAssistantNav(
  permissions: string[] | undefined,
  role?: string | null
): AssistantNavGroup[] {
  return getVisibleStaffNav(permissions, role).map((group) => ({
    titleKey: group.titleKey,
    items: group.items.map((item) => ({
      key: item.key,
      path: item.path,
      permission: item.permission,
      icon: item.icon,
      labels: item.labels,
    })),
  }))
}

export function getRequiredAssistantPermission(pathname: string): string | null {
  return getRequiredPermissionForPath(pathname)
}

export function getFirstAssistantPath(
  permissions: string[] | undefined,
  role?: string | null
): string | null {
  return getFirstStaffPath(permissions, role)
}
