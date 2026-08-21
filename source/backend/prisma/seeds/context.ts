import type {
  Category,
  Content,
  Coupon,
  Course,
  File,
  Product,
  Tenant,
  User,
} from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { SeedConfig } from './config';

export interface SeededUsers {
  superAdmin: User | null;
  admins: User[];
  instructors: User[];
  teachers: User[];
  students: User[];
  all: User[];
  byRole: Map<string, User[]>;
}

export interface SeedContext {
  prisma: PrismaClient;
  config: SeedConfig;
  tenant: Tenant;
  tenantId: string;
  users: SeededUsers;
  categories: Category[];
  parentCategories: Category[];
  childCategories: Category[];
  courses: Course[];
  products: Product[];
  coupons: Coupon[];
  contentPosts: Content[];
  files: File[];
}

export function createEmptyUsers(): SeededUsers {
  return {
    superAdmin: null,
    admins: [],
    instructors: [],
    teachers: [],
    students: [],
    all: [],
    byRole: new Map(),
  };
}

export function initContext(
  prisma: PrismaClient,
  config: SeedConfig,
  tenant: Tenant,
): SeedContext {
  return {
    prisma,
    config,
    tenant,
    tenantId: tenant.id,
    users: createEmptyUsers(),
    categories: [],
    parentCategories: [],
    childCategories: [],
    courses: [],
    products: [],
    coupons: [],
    contentPosts: [],
    files: [],
  };
}
