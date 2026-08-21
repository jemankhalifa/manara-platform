import { QUESTION_BANK_UNCATEGORIZED } from "@/lib/answer-explanation"

export const QUESTION_BANK_PARENT_DROP_KEY = "__parent_drop__"

export type QuestionBankFolderRow = {
  id: string
  name: string
  parentId?: string | null
  order?: number | null
  _count?: { items?: number; children?: number }
}

export const FREE_FOLDER_PALETTE = [
  { bg: "bg-sky-50", border: "border-sky-200", icon: "text-sky-600" },
  { bg: "bg-teal-50", border: "border-teal-200", icon: "text-teal-600" },
  { bg: "bg-indigo-50", border: "border-indigo-200", icon: "text-indigo-600" },
  { bg: "bg-rose-50", border: "border-rose-200", icon: "text-rose-600" },
  { bg: "bg-lime-50", border: "border-lime-200", icon: "text-lime-600" },
]

export function freeFolderStyle(key: string) {
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i) * (i + 1)) % FREE_FOLDER_PALETTE.length
  return FREE_FOLDER_PALETTE[hash] ?? FREE_FOLDER_PALETTE[0]
}

export function buildFolderPathMap(folders: QuestionBankFolderRow[]): Map<string, string> {
  const byId = new Map(folders.map((f) => [f.id, f]))
  const map = new Map<string, string>()
  for (const f of folders) {
    const parts: string[] = []
    let walk: string | null = f.id
    const seen = new Set<string>()
    while (walk) {
      if (seen.has(walk)) break
      seen.add(walk)
      const node = byId.get(walk)
      if (!node) break
      parts.unshift(node.name)
      walk = node.parentId ?? null
    }
    map.set(f.id, parts.join(" / "))
  }
  return map
}

export function isFolderInsideTree(
  folders: QuestionBankFolderRow[],
  candidateId: string,
  rootId: string,
): boolean {
  const byId = new Map(folders.map((f) => [f.id, f]))
  let walk: string | null = candidateId
  const seen = new Set<string>()
  while (walk) {
    if (walk === rootId) return true
    if (seen.has(walk)) break
    seen.add(walk)
    walk = byId.get(walk)?.parentId ?? null
  }
  return false
}

export function itemMatchesFolderCategory(
  category: string | null | undefined,
  folderId: string,
  pathMap: Map<string, string>,
  folders: QuestionBankFolderRow[],
): boolean {
  const cat = category?.trim() ?? ""
  if (!cat) return false
  const path = pathMap.get(folderId)
  if (path && cat === path) return true
  const folder = folders.find((f) => f.id === folderId)
  if (folder && !folder.parentId && cat === folder.name) return true
  return false
}

export type FolderMatchableItem = {
  folderId?: string | null
  category?: string | null
}

/** Questions directly in this folder (not nested subfolders). */
export function itemBelongsToFolderDirect(
  item: FolderMatchableItem,
  folderId: string,
  pathMap: Map<string, string>,
  folders: QuestionBankFolderRow[],
): boolean {
  if (item.folderId === folderId) return true
  if (!item.folderId) {
    return itemMatchesFolderCategory(item.category, folderId, pathMap, folders)
  }
  return false
}

/** Questions anywhere under this folder (including subfolders / category paths). */
export function itemBelongsToFolderTree(
  item: FolderMatchableItem,
  rootFolderId: string,
  folders: QuestionBankFolderRow[],
  pathMap: Map<string, string>,
): boolean {
  if (item.folderId) {
    if (item.folderId === rootFolderId) return true
    return isFolderInsideTree(folders, item.folderId, rootFolderId)
  }
  const cat = item.category?.trim() ?? ""
  if (!cat) return false
  const path = pathMap.get(rootFolderId) ?? ""
  const rootName = folders.find((f) => f.id === rootFolderId)?.name ?? ""
  const basePath = path || rootName
  if (!basePath) return false
  return cat === basePath || cat.startsWith(`${basePath} / `)
}

export function isItemUncategorized(
  item: FolderMatchableItem,
  folders: QuestionBankFolderRow[],
  pathMap: Map<string, string>,
): boolean {
  if (item.folderId) return false
  const cat = item.category?.trim() ?? ""
  if (!cat) return true
  for (const folder of folders) {
    if (itemBelongsToFolderTree(item, folder.id, folders, pathMap)) return false
  }
  return true
}

export function isUncategorizedFolderCategory(
  category: string | null | undefined,
  pathMap: Map<string, string>,
  folders: QuestionBankFolderRow[],
): boolean {
  return isItemUncategorized({ folderId: null, category }, folders, pathMap)
}

export function countItemsForFolder<T extends FolderMatchableItem>(
  folderId: string,
  items: T[],
  pathMap: Map<string, string>,
  folders: QuestionBankFolderRow[],
): number {
  return items.filter((item) => itemBelongsToFolderTree(item, folderId, folders, pathMap)).length
}

export type FolderTileEntry = {
  key: string
  label: string
  count: number
  style: { bg: string; border: string; icon: string }
}

export function buildChildFolderEntries(
  folders: QuestionBankFolderRow[],
  parentId: string | null,
  countForFolder: (folderId: string) => number,
  uncategorizedCount = 0,
  uncategorizedLabel = "Uncategorized",
): FolderTileEntry[] {
  const childFolders = folders
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))

  const entries: FolderTileEntry[] = childFolders.map((f) => ({
    key: f.id,
    label: f.name,
    count: countForFolder(f.id),
    style: freeFolderStyle(f.id),
  }))

  if (!parentId && uncategorizedCount > 0) {
    entries.push({
      key: QUESTION_BANK_UNCATEGORIZED,
      label: uncategorizedLabel,
      count: uncategorizedCount,
      style: { bg: "bg-slate-50", border: "border-slate-200", icon: "text-slate-500" },
    })
  }

  return entries
}

export function flattenFolderPathOptions(
  folders: QuestionBankFolderRow[],
  pathMap: Map<string, string>,
  parentId: string | null = null,
  depth = 0,
): Array<{ value: string; label: string }> {
  const children = folders
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
  const out: Array<{ value: string; label: string }> = []
  for (const child of children) {
    const path = pathMap.get(child.id) ?? child.name
    out.push({ value: path, label: `${"— ".repeat(depth)}${child.name}` })
    out.push(...flattenFolderPathOptions(folders, pathMap, child.id, depth + 1))
  }
  return out
}
