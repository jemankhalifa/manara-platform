import { isCourseFieldEnabledForTenant } from './course-field-controls';

export async function isDemoClassBookingEnabledForTenant(
  tenantId?: string | null
): Promise<boolean> {
  return isCourseFieldEnabledForTenant('demo_class_booking', tenantId);
}
