import { faker } from '@faker-js/faker';

faker.seed(Number(process.env.SEED_FAKER_SEED) || 20260628);

export { faker };

export const COURSE_STATUSES = ['PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const;
export const ORDER_STATUSES = ['COMPLETED', 'COMPLETED', 'PENDING', 'CANCELLED', 'REFUNDED'] as const;
export const PRODUCT_TYPES = ['DIGITAL', 'PHYSICAL', 'DIGITAL', 'DIGITAL'] as const;
export const PRODUCT_STATUSES = ['active', 'active', 'active', 'draft'] as const;
export const REVIEW_STATUSES = ['APPROVED', 'APPROVED', 'PENDING', 'REJECTED'] as const;

export const CATEGORY_NAMES = [
  'Programming',
  'Design',
  'Business',
  'Marketing',
  'Languages',
  'Science',
  'Mathematics',
  'Health',
  'Music',
  'Photography',
] as const;

export const COURSE_LEVELS = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
  'All Levels',
] as const;

export function randomPastDate(daysBack = 365): Date {
  return faker.date.past({ years: 1, refDate: new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000) });
}

export function randomFutureDate(daysAhead = 90): Date {
  return faker.date.soon({ days: daysAhead });
}

export function randomPhone(): string {
  return `+20${faker.string.numeric(10)}`;
}

export function randomPrice(min = 49, max = 2999): number {
  return Math.round(faker.number.float({ min, max, fractionDigits: 2 }) * 100) / 100;
}

export function randomDiscount(price: number): number | null {
  if (faker.number.int({ min: 0, max: 100 }) < 35) {
    const pct = faker.number.int({ min: 5, max: 40 });
    return Math.round(price * (1 - pct / 100) * 100) / 100;
  }
  return null;
}

export function arabicTitle(base: string): string {
  const prefixes = ['دورة', 'برنامج', 'مسار', 'تدريب'];
  return `${faker.helpers.arrayElement(prefixes)} ${base}`;
}

export function htmlArticle(): string {
  const paragraphs = faker.helpers.multiple(() => `<p>${faker.lorem.paragraph()}</p>`, {
    count: { min: 4, max: 8 },
  });
  return `<article>${paragraphs.join('\n')}</article>`;
}

export function tagsJson(count = 3): string {
  return JSON.stringify(
    faker.helpers.multiple(() => faker.word.noun(), { count: { min: 2, max: count } }),
  );
}
