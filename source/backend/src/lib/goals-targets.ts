/**
 * Goals Targets tenant helpers — backend only. Never affects other tenants.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const GOALS_TARGETS_SUBDOMAIN = 'goals-targets';
export const GOALS_TARGETS_TRIAL_DAYS = 3;
export const GOALS_TARGETS_TRIAL_EXPIRY_WARNING_HOURS = 24;

export type GoalsTargetsTrialPolicy = 'registration' | 'first_login' | 'explicit_opt_in';

export function isGoalsTargetsTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return blob.includes('goals-targets') || blob.includes('goalstargets');
}

export async function getCurrentGoalsTargetsTenant() {
  const tenantId = getTenantId();
  if (!tenantId) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true, customDomain: true, features: true },
  });
  if (!tenant || !isGoalsTargetsTenantRecord(tenant)) return null;
  return tenant;
}

export async function isCurrentTenantGoalsTargets(): Promise<boolean> {
  return Boolean(await getCurrentGoalsTargetsTenant());
}

function parseJsonRecord(val: string | null): Record<string, unknown> {
  if (!val) return {};
  try {
    const parsed = JSON.parse(val) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function getGoalsTargetsTrialPolicy(featuresJson: string | null): GoalsTargetsTrialPolicy {
  const features = parseJsonRecord(featuresJson);
  const policy = String(features.trial_policy || features.recommendations_trial_policy || 'registration');
  if (policy === 'first_login' || policy === 'explicit_opt_in') return policy;
  return 'registration';
}

export function isGoalsTargetsLivePaymentsEnabled(featuresJson: string | null): boolean {
  const features = parseJsonRecord(featuresJson);
  return features.live_payments === true;
}

/** Minimal CSV parser for recommendation bulk import (comma-separated, quoted fields supported). */
export function parseCsvToRows(csv: string): Array<Record<string, string>> {
  const lines = csv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });
    rows.push(row);
  }
  return rows;
}
