import bcrypt from 'bcryptjs';

const cache = new Map<string, string>();

export async function hashPassword(plain: string): Promise<string> {
  const cached = cache.get(plain);
  if (cached) return cached;
  const hash = await bcrypt.hash(plain, 12);
  cache.set(plain, hash);
  return hash;
}
