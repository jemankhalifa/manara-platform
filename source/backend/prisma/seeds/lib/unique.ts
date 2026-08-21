import { faker } from '@faker-js/faker';

const usedEmails = new Set<string>();
const usedSlugs = new Set<string>();
const usedCodes = new Set<string>();
const usedSkus = new Set<string>();

function scopedKey(scope: string, value: string): string {
  return `${scope}::${value}`;
}

export function uniqueEmail(scope: string, prefix?: string): string {
  for (let i = 0; i < 1000; i++) {
    const local = prefix
      ? `${prefix}.${faker.string.alphanumeric(6).toLowerCase()}`
      : faker.internet.username().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const email = `${local}@${scope}.seed.local`;
    const key = scopedKey(scope, email);
    if (!usedEmails.has(key)) {
      usedEmails.add(key);
      return email;
    }
  }
  throw new Error(`Failed to generate unique email for scope ${scope}`);
}

export function uniqueSlug(scope: string, base?: string): string {
  const root = (base || faker.lorem.words(3))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  for (let i = 0; i < 1000; i++) {
    const slug = i === 0 ? root : `${root}-${i}`;
    const key = scopedKey(scope, slug);
    if (!usedSlugs.has(key)) {
      usedSlugs.add(key);
      return slug;
    }
  }
  throw new Error(`Failed to generate unique slug for scope ${scope}`);
}

export function uniqueCode(scope: string, prefix = 'SAVE'): string {
  for (let i = 0; i < 1000; i++) {
    const code = `${prefix}${faker.string.alphanumeric(6).toUpperCase()}`;
    const key = scopedKey(scope, code);
    if (!usedCodes.has(key)) {
      usedCodes.add(key);
      return code;
    }
  }
  throw new Error(`Failed to generate unique code for scope ${scope}`);
}

export function uniqueSku(scope: string): string {
  for (let i = 0; i < 1000; i++) {
    const sku = `SKU-${faker.string.alphanumeric(8).toUpperCase()}`;
    const key = scopedKey(scope, sku);
    if (!usedSkus.has(key)) {
      usedSkus.add(key);
      return sku;
    }
  }
  throw new Error(`Failed to generate unique SKU for scope ${scope}`);
}

export function uniqueCertificateNo(): string {
  return `CERT-${faker.string.alphanumeric(12).toUpperCase()}`;
}

export function resetUniqueRegistry(): void {
  usedEmails.clear();
  usedSlugs.clear();
  usedCodes.clear();
  usedSkus.clear();
}
