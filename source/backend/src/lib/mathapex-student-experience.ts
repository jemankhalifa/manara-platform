import prisma from "../config/database";
import { getTenantId } from "../config/tenant-context";
import { isMathapexTenantRecord } from "./mathapex";

export const MATHAPEX_STUDENT_EXPERIENCE_FEATURE =
  "mathapex_student_experience_v1" as const;

export type TenantCapabilityRecord = {
  id?: string;
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
  features?: string | null;
};

export function hasMathapexStudentExperience(
  tenant: TenantCapabilityRecord | null | undefined,
): boolean {
  if (!tenant || !isMathapexTenantRecord(tenant)) return false;

  try {
    const features = tenant.features ? JSON.parse(tenant.features) : {};
    return features?.[MATHAPEX_STUDENT_EXPERIENCE_FEATURE] === true;
  } catch {
    return false;
  }
}

export async function requireMathapexStudentExperience() {
  const tenantId = getTenantId();
  if (!tenantId) {
    throw new Error("MATHAPEX_STUDENT_EXPERIENCE_REQUIRED");
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      subdomain: true,
      name: true,
      customDomain: true,
      features: true,
    },
  });

  if (!tenant || !hasMathapexStudentExperience(tenant)) {
    throw new Error("MATHAPEX_STUDENT_EXPERIENCE_REQUIRED");
  }

  return tenant;
}
