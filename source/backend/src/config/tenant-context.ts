import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  tenantId: string | null;
  isSuperAdmin: boolean;
  tenantStatus?: string;
}

export const tenantStorage = new AsyncLocalStorage<TenantContext>();

export function getTenantContext(): TenantContext {
  return tenantStorage.getStore() || { tenantId: null, isSuperAdmin: false };
}

export function getTenantId(): string | null {
  return getTenantContext().tenantId;
}

export function getTenantStatus(): string | undefined {
  return getTenantContext().tenantStatus;
}

export function isSuperAdminContext(): boolean {
  return getTenantContext().isSuperAdmin;
}
