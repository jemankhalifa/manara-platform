/**
 * Per-student course access: window starts at enrollment `startsAt`;
 * if `accessDurationDays` is set on the course, `expiresAt` is that many days after `startsAt`.
 */

export function computeEnrollmentExpiryDates(
  startsAt: Date,
  accessDurationDays: number | null | undefined
): { startsAt: Date; expiresAt: Date | null } {
  const start = new Date(startsAt.getTime());
  if (accessDurationDays != null && accessDurationDays > 0) {
    const expiresAt = new Date(start);
    expiresAt.setDate(expiresAt.getDate() + accessDurationDays);
    return { startsAt: start, expiresAt };
  }
  return { startsAt: start, expiresAt: null };
}

/** Active enrollment with optional expiry: unlimited if `expiresAt` is null.
 * COMPLETED means the student finished the course but still owns access.
 */
export function isEnrollmentAccessCurrentlyValid(enrollment: {
  status: string;
  expiresAt?: Date | null;
}): boolean {
  const status = String(enrollment.status || '').toUpperCase();
  if (status !== 'ACTIVE' && status !== 'COMPLETED') return false;
  if (!enrollment.expiresAt) return true;
  return enrollment.expiresAt.getTime() > Date.now();
}

/** New purchase/assignment should apply when no row exists, or status not ACTIVE/COMPLETED, or access window ended. */
export function enrollmentNeedsRenewalOrPurchase(
  existing: { status: string; expiresAt?: Date | null } | null
): boolean {
  if (!existing) return true;
  const status = String(existing.status || '').toUpperCase();
  if (status === 'CANCELLED' || status === 'EXPIRED') return true;
  if (status !== 'ACTIVE' && status !== 'COMPLETED') return true;
  return !isEnrollmentAccessCurrentlyValid(existing);
}
