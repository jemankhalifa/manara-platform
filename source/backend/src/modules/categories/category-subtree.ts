import prisma from '../../config/database';

export type CategoryTreeRow = { id: string; parentId: string | null; slug: string };

export type CategoryParentRow = { id: string; parentId: string | null };

/** DFS category ids under `rootCategoryId` (includes root), using a preloaded tenant category list. */
export function collectSubtreeIds(rows: CategoryParentRow[], rootCategoryId: string): string[] {
  const byParent = new Map<string | null, string[]>();
  for (const r of rows) {
    const k = r.parentId ?? null;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k)!.push(r.id);
  }
  const ids: string[] = [];
  const stack = [rootCategoryId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    for (const ch of byParent.get(id) ?? []) stack.push(ch);
  }
  return ids;
}

/** DFS slugs under `rootCategoryId` (includes root), using a preloaded tenant category list. */
export function collectSubtreeSlugs(rows: CategoryTreeRow[], rootCategoryId: string): string[] {
  const byParent = new Map<string | null, string[]>();
  for (const r of rows) {
    const k = r.parentId ?? null;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k)!.push(r.id);
  }
  const idToSlug = new Map(rows.map((r) => [r.id, r.slug]));

  const slugs: string[] = [];
  const stack = [rootCategoryId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const slug = idToSlug.get(id);
    if (slug?.trim()) slugs.push(slug);
    for (const ch of byParent.get(id) ?? []) stack.push(ch);
  }
  return slugs;
}

/**
 * All category slugs in the subtree rooted at `rootCategoryId` (including the root), for active categories.
 */
export async function getCategorySubtreeSlugs(opts: {
  rootCategoryId: string;
  tenantId: string | null | undefined;
  service: string;
}): Promise<string[]> {
  const { rootCategoryId, tenantId, service } = opts;
  const rows = await prisma.category.findMany({
    where: {
      status: 'active',
      service,
      ...(tenantId ? { tenantId } : {}),
    },
    select: { id: true, parentId: true, slug: true },
  });
  return collectSubtreeSlugs(rows, rootCategoryId);
}
