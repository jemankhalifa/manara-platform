type TenantLike = Record<string, unknown>

/**
 * For student-only tenant hosts, force registrationMode when applicable.
 * Stub — full host list can be restored later without affecting MathApex courses.
 */
export function applyStudentOnlyRegistrationForHost<T extends TenantLike>(
  config: T,
  _host?: string | null,
): T {
  return config
}

export function isTenantStudentOnlyHost(_host?: string | null) {
  return false
}

export default applyStudentOnlyRegistrationForHost
