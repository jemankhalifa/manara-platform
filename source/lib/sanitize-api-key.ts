/** Strip invisible Unicode (RTL marks, zero-width chars) and non-ASCII from API keys. */
export function sanitizeApiKey(key: string | undefined | null): string {
  if (!key) return '';
  return key.replace(/[^\x20-\x7E]/g, '').trim();
}
