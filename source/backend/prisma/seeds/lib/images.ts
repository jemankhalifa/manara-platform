import fs from 'fs/promises';
import https from 'https';
import path from 'path';
import { randomUUID } from 'crypto';

function followDownload(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const request = (target: string, redirects = 0) => {
      if (redirects > 5) {
        reject(new Error('Too many redirects'));
        return;
      }
      https
        .get(target, { headers: { 'User-Agent': 'AnmkaSeed/1.0' } }, (res) => {
          if (
            res.statusCode &&
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            const next = res.headers.location.startsWith('http')
              ? res.headers.location
              : new URL(res.headers.location, target).toString();
            request(next, redirects + 1);
            return;
          }
          if (res.statusCode !== 200) {
            reject(new Error(`Image download failed: HTTP ${res.statusCode}`));
            return;
          }
          const chunks: Buffer[] = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => resolve(Buffer.concat(chunks)));
        })
        .on('error', reject);
    };
    request(url);
  });
}

export async function downloadSeedImage(
  uploadDir: string,
  tenantSlug: string,
  options?: { width?: number; height?: number; seed?: string },
): Promise<string> {
  const width = options?.width ?? 800;
  const height = options?.height ?? 600;
  const seed = options?.seed ?? randomUUID();
  const relDir = path.join('seed', tenantSlug);
  const absDir = path.join(uploadDir, relDir);
  await fs.mkdir(absDir, { recursive: true });

  const filename = `${seed}.jpg`;
  const absPath = path.join(absDir, filename);
  const picsumUrl = `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;

  try {
    const buffer = await followDownload(picsumUrl);
    await fs.writeFile(absPath, buffer);
    const relPath = path.posix.join('seed', tenantSlug, filename);
    return `/uploads/${relPath}`;
  } catch {
    return picsumUrl;
  }
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const i = nextIndex++;
      results[i] = await fn(items[i], i);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export function placeholderGallery(count: number, seedBase: string): string {
  const urls = Array.from({ length: count }, (_, i) =>
    `https://picsum.photos/seed/${encodeURIComponent(`${seedBase}-g${i}`)}/640/480`,
  );
  return JSON.stringify(urls);
}
