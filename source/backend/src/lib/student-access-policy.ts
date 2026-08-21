/**
 * Tenant Payment Settings: student access mode (monthly | forever) + alert window.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export type StudentAccessMode = 'monthly' | 'forever';

export interface StudentAccessPolicy {
  mode: StudentAccessMode;
  /** Days of access when mode is monthly. */
  durationDays: number;
  /** Days before endDate/expiresAt to alert students + admins. */
  alertDays: number;
}

export const DEFAULT_STUDENT_ACCESS_POLICY: StudentAccessPolicy = {
  mode: 'forever',
  durationDays: 30,
  alertDays: 7,
};

const FOREVER_YEARS = 100;

function parsePositiveInt(raw: string | null | undefined, fallback: number): number {
  const n = Number.parseInt(String(raw ?? '').trim(), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, 3650);
}

function parseMode(raw: string | null | undefined): StudentAccessMode {
  const v = String(raw ?? '').trim().toLowerCase();
  return v === 'monthly' ? 'monthly' : 'forever';
}

async function readPaymentSetting(
  key: string,
  tenantId: string | null
): Promise<string | null> {
  if (tenantId) {
    const tenantRow = await prisma.platformSetting.findFirst({
      where: { tenantId, group: 'payment', key },
      select: { value: true },
    });
    if (tenantRow?.value != null && String(tenantRow.value).trim() !== '') {
      return String(tenantRow.value);
    }
  }
  const globalRow = await prisma.platformSetting.findFirst({
    where: { tenantId: null, group: 'payment', key },
    select: { value: true },
  });
  return globalRow?.value != null ? String(globalRow.value) : null;
}

export async function getStudentAccessPolicy(
  tenantId?: string | null
): Promise<StudentAccessPolicy> {
  const tid = tenantId === undefined ? getTenantId() : tenantId;
  const [modeRaw, durationRaw, alertRaw] = await Promise.all([
    readPaymentSetting('student_access_mode', tid),
    readPaymentSetting('student_access_duration_days', tid),
    readPaymentSetting('subscription_expiry_alert_days', tid),
  ]);
  return {
    mode: parseMode(modeRaw),
    durationDays: parsePositiveInt(durationRaw, DEFAULT_STUDENT_ACCESS_POLICY.durationDays),
    alertDays: parsePositiveInt(alertRaw, DEFAULT_STUDENT_ACCESS_POLICY.alertDays),
  };
}

/** End date for timed enrollment / chapter / lesson access. Null = forever. */
export function computeAccessExpiresAt(
  policy: StudentAccessPolicy,
  from: Date = new Date()
): Date | null {
  if (policy.mode === 'forever') return null;
  const end = new Date(from);
  end.setDate(end.getDate() + policy.durationDays);
  return end;
}

/**
 * Subscription rows require a non-null endDate.
 * Forever → far-future date; monthly → platform duration (overrides plan days).
 */
export function computeSubscriptionEndDate(
  policy: StudentAccessPolicy,
  planDurationDays: number,
  from: Date = new Date()
): Date {
  if (policy.mode === 'forever') {
    const end = new Date(from);
    end.setFullYear(end.getFullYear() + FOREVER_YEARS);
    return end;
  }
  const days = policy.durationDays > 0 ? policy.durationDays : Math.max(1, planDurationDays || 30);
  const end = new Date(from);
  end.setDate(end.getDate() + days);
  return end;
}

export function isTimedAccessCurrentlyValid(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return true;
  return expiresAt.getTime() > Date.now();
}
