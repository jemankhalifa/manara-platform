"use client"

import { useRef, useState } from "react"
import { motion } from "framer-motion"
import { Folder, GripVertical, FolderUp, FolderPlus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QUESTION_BANK_UNCATEGORIZED } from "@/lib/answer-explanation"
import {
  QUESTION_BANK_PARENT_DROP_KEY,
  type FolderTileEntry,
  type QuestionBankFolderRow,
  isFolderInsideTree,
} from "@/lib/question-bank-folders"

const DEFAULT_ITEM_DRAG_MIME = "application/x-question-bank-ids"

type QuestionBankFolderTileGridProps = {
  entries: FolderTileEntry[]
  folders: QuestionBankFolderRow[]
  selectedFolder: string | null
  currentFolderMeta: QuestionBankFolderRow | null | undefined
  isAr: boolean
  canDragFolders: boolean
  updateFolder?: (
    id: string,
    data: { name?: string; parentId?: string | null; order?: number },
  ) => Promise<{ success: boolean; message?: string }>
  moveItemsToFolder?: (
    targetFolderId: string,
    itemIds: string[],
  ) => Promise<{ success: boolean; message?: string }>
  itemDragMimeType?: string
  dragItemIds?: string[] | null
  onFolderOpen: (folderKey: string) => void
  onFolderMoved?: () => void
  onItemsMoved?: () => void
  onMoveError?: (message: string) => void
  emptyHint?: string
  countLabel?: (count: number) => string
  emptyFolderHint?: string
  itemsDropHint?: string
  onCreateFolder?: () => void
  creatingFolder?: boolean
}

export function QuestionBankFolderTileGrid({
  entries,
  folders,
  selectedFolder,
  currentFolderMeta,
  isAr,
  canDragFolders,
  updateFolder,
  moveItemsToFolder,
  itemDragMimeType = DEFAULT_ITEM_DRAG_MIME,
  dragItemIds = null,
  onFolderOpen,
  onFolderMoved,
  onItemsMoved,
  onMoveError,
  emptyHint,
  countLabel,
  emptyFolderHint,
  itemsDropHint,
  onCreateFolder,
  creatingFolder = false,
}: QuestionBankFolderTileGridProps) {
  const [dragFolderId, setDragFolderId] = useState<string | null>(null)
  const [dropFolderKey, setDropFolderKey] = useState<string | null>(null)
  const moveInFlight = useRef(false)
  const dragFolderIdRef = useRef<string | null>(null)
  const FOLDER_DRAG_PREFIX = "qb-folder:"

  const dragEnabled = canDragFolders && !!updateFolder
  const itemDropEnabled = !!moveItemsToFolder && !!selectedFolder

  const parseDragItemIds = (e: React.DragEvent): string[] => {
    try {
      const raw =
        e.dataTransfer.getData(itemDragMimeType) || e.dataTransfer.getData("text/plain")
      if (!raw || raw.startsWith(FOLDER_DRAG_PREFIX)) return dragItemIds ?? []
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean)
      if (typeof parsed === "string" && parsed) return [parsed]
    } catch {
      /* ignore */
    }
    return dragItemIds ?? []
  }

  const handleMoveItems = async (itemIds: string[], targetFolderId: string) => {
    if (!moveItemsToFolder || itemIds.length === 0 || moveInFlight.current) return
    moveInFlight.current = true
    try {
      const res = await moveItemsToFolder(targetFolderId, itemIds)
      if (!res.success) {
        onMoveError?.(res.message || (isAr ? "فشل النقل" : "Move failed"))
        return
      }
      onItemsMoved?.()
    } finally {
      moveInFlight.current = false
    }
  }

  const handleMoveFolder = async (folderId: string, targetParentId: string | null) => {
    if (!updateFolder || folderId === QUESTION_BANK_UNCATEGORIZED) return
    const dragged = folders.find((f) => f.id === folderId)
    const currentParentId = dragged?.parentId ?? null
    if (currentParentId === targetParentId) {
      onMoveError?.(
        isAr ? "المجلد موجود بالفعل في هذا المستوى" : "Folder is already at this level",
      )
      return
    }
    if (targetParentId && isFolderInsideTree(folders, targetParentId, folderId)) {
      onMoveError?.(
        isAr
          ? "لا يمكن نقل المجلد داخل نفسه أو داخل مجلد فرعي"
          : "Cannot move folder into itself or a subfolder",
      )
      return
    }
    const res = await updateFolder(folderId, { parentId: targetParentId })
    if (!res.success) {
      onMoveError?.(res.message || (isAr ? "فشل نقل المجلد" : "Failed to move folder"))
      return
    }
    setDragFolderId(null)
    setDropFolderKey(null)
    onFolderMoved?.()
  }

  const onFolderDragOver = (e: React.DragEvent, folderKey: string) => {
    const types = [...e.dataTransfer.types]
    const hasFolderMime = types.includes("application/x-question-bank-folder-id")
    const hasFolderDrag =
      Boolean(dragFolderIdRef.current) || Boolean(dragFolderId) || hasFolderMime
    const hasItemMime = types.includes(itemDragMimeType)
    const hasItemDrag =
      Boolean(dragItemIds?.length) ||
      hasItemMime ||
      (!hasFolderDrag && types.includes("text/plain"))
    if (!hasItemDrag && !hasFolderDrag) return
    if (folderKey === QUESTION_BANK_UNCATEGORIZED && hasFolderDrag) return
    if (folderKey === QUESTION_BANK_PARENT_DROP_KEY && !hasFolderDrag) return
    if (hasFolderDrag && dragFolderIdRef.current && folderKey === dragFolderIdRef.current) return
    if (!moveItemsToFolder && hasItemDrag && !hasFolderDrag) return
    if (!updateFolder && hasFolderDrag) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = "move"
    if (dropFolderKey !== folderKey) setDropFolderKey(folderKey)
  }

  const onFolderDragLeave = (e: React.DragEvent, folderKey: string) => {
    const related = e.relatedTarget as Node | null
    if (related && (e.currentTarget as HTMLElement).contains(related)) return
    if (dropFolderKey === folderKey) setDropFolderKey(null)
  }

  const resolveDraggedFolderId = (e: React.DragEvent): string => {
    const fromMime = e.dataTransfer.getData("application/x-question-bank-folder-id")
    const fromText = e.dataTransfer.getData("text/plain")
    const fromPrefix =
      fromText.startsWith(FOLDER_DRAG_PREFIX) ? fromText.slice(FOLDER_DRAG_PREFIX.length) : ""
    return dragFolderIdRef.current || dragFolderId || fromMime || fromPrefix || ""
  }

  const onFolderDrop = async (e: React.DragEvent, folderKey: string) => {
    e.preventDefault()
    e.stopPropagation()
    const resolvedFolderId = resolveDraggedFolderId(e)
    if (resolvedFolderId && updateFolder) {
      setDropFolderKey(null)
      dragFolderIdRef.current = null
      setDragFolderId(null)
      if (folderKey === QUESTION_BANK_PARENT_DROP_KEY) {
        await handleMoveFolder(resolvedFolderId, currentFolderMeta?.parentId ?? null)
        return
      }
      if (folderKey !== QUESTION_BANK_UNCATEGORIZED && resolvedFolderId !== folderKey) {
        await handleMoveFolder(resolvedFolderId, folderKey)
      }
      return
    }
    const ids = parseDragItemIds(e)
    setDropFolderKey(null)
    if (!ids.length) return
    await handleMoveItems(ids, folderKey)
  }

  const onFolderDragStart = (e: React.DragEvent, folderKey: string) => {
    if (!dragEnabled || folderKey === QUESTION_BANK_UNCATEGORIZED) {
      e.preventDefault()
      return
    }
    e.stopPropagation()
    dragFolderIdRef.current = folderKey
    e.dataTransfer.setData("application/x-question-bank-folder-id", folderKey)
    e.dataTransfer.setData("text/plain", `${FOLDER_DRAG_PREFIX}${folderKey}`)
    e.dataTransfer.effectAllowed = "move"
    const card = (e.currentTarget as HTMLElement).closest("[data-folder-tile]") as HTMLElement | null
    if (card) e.dataTransfer.setDragImage(card, 24, 24)
    requestAnimationFrame(() => setDragFolderId(folderKey))
  }

  const onFolderDragEnd = () => {
    dragFolderIdRef.current = null
    setDragFolderId(null)
    setDropFolderKey(null)
  }

  const defaultCountLabel = (count: number) =>
    count === 0
      ? emptyFolderHint ?? (isAr ? "لا توجد عناصر بعد" : "No items yet")
      : isAr
        ? `${count} عنصر`
        : `${count} item${count === 1 ? "" : "s"}`

  const resolveCountLabel = countLabel ?? defaultCountLabel

  return (
    <div className="space-y-3">
      {itemDropEnabled && itemsDropHint ? (
        <p className="text-xs text-[#64748B]">{itemsDropHint}</p>
      ) : null}
      {dragEnabled && selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED ? (
        <p className="text-xs text-[#64748B]">
          {isAr
            ? "اسحب المجلد وأفلته داخل مجلد آخر للتداخل، أو في المنطقة العلوية لنقله للمستوى الأعلى."
            : "Drag a folder onto another to nest it, or onto the top zone to move it up one level."}
        </p>
      ) : null}
      {dragEnabled && selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED ? (
        <div
          onDragOver={(e) => onFolderDragOver(e, QUESTION_BANK_PARENT_DROP_KEY)}
          onDragLeave={(e) => onFolderDragLeave(e, QUESTION_BANK_PARENT_DROP_KEY)}
          onDrop={(e) => void onFolderDrop(e, QUESTION_BANK_PARENT_DROP_KEY)}
          className={`rounded-xl border-2 border-dashed px-4 py-3 text-center text-sm transition-all ${
            dropFolderKey === QUESTION_BANK_PARENT_DROP_KEY
              ? "border-primary bg-primary/10 text-primary"
              : dragFolderId
                ? "border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]"
                : "border-transparent py-0 opacity-0 pointer-events-none h-0 overflow-hidden"
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <FolderUp className="h-4 w-4 shrink-0" />
            {dropFolderKey === QUESTION_BANK_PARENT_DROP_KEY
              ? isAr
                ? "أفلت هنا للنقل للمستوى الأعلى"
                : "Drop here to move up one level"
              : isAr
                ? "اسحب المجلد هنا لنقله خارج هذا المجلد"
                : "Drag a folder here to move it out of this folder"}
          </span>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((folder) => {
          const isDropTarget = dropFolderKey === folder.key
          const isFolderDragging = Boolean(dragFolderId)
          const isItemDragging = Boolean(dragItemIds?.length)
          const canDragFolder = dragEnabled && folder.key !== QUESTION_BANK_UNCATEGORIZED
          const isDragSource = dragFolderId === folder.key

          return (
            <motion.div
              key={folder.key}
              data-folder-tile={folder.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={`group rounded-2xl border-2 p-5 text-start transition-all hover:shadow-md ${
                isDragSource
                  ? "border-dashed border-primary/50 bg-primary/5 opacity-70"
                  : `${folder.style.bg} ${folder.style.border}`
              } ${
                isDropTarget && !isDragSource
                  ? "ring-2 ring-primary ring-offset-2 scale-[1.02]"
                  : ""
              } ${isFolderDragging && !isDropTarget && !isDragSource ? "opacity-90" : ""}`}
              onDragOver={(e) => onFolderDragOver(e, folder.key)}
              onDragLeave={(e) => onFolderDragLeave(e, folder.key)}
              onDrop={(e) => void onFolderDrop(e, folder.key)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  {canDragFolder ? (
                    <div
                      draggable
                      onDragStart={(e) => onFolderDragStart(e, folder.key)}
                      onDragEnd={onFolderDragEnd}
                      className="mt-0.5 flex h-10 w-5 shrink-0 cursor-grab items-center justify-center rounded-md active:cursor-grabbing hover:bg-white/70"
                      title={isAr ? "اسحب لنقل المجلد" : "Drag to move folder"}
                      aria-label={isAr ? "اسحب لنقل المجلد" : "Drag to move folder"}
                    >
                      <GripVertical className="h-4 w-4 text-slate-400 opacity-60 group-hover:opacity-100" />
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onFolderOpen(folder.key)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-start"
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ${folder.style.icon}`}
                    >
                      <Folder className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 pt-1">
                      <h3 className="text-lg font-bold text-[#0F172A] truncate">
                        {isDragSource
                          ? isAr
                            ? "جارٍ نقل المجلد…"
                            : "Moving folder…"
                          : folder.label}
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {isDragSource
                          ? isAr
                            ? "أفلت على مجلد آخر لتداخله داخله"
                            : "Drop onto another folder to nest"
                          : isDropTarget && isFolderDragging
                            ? isAr
                              ? "أفلت هنا لوضعه داخل هذا المجلد"
                              : "Drop to nest inside this folder"
                            : isDropTarget && isItemDragging
                              ? isAr
                                ? "أفلت هنا لنقل الاختبار"
                                : "Drop here to move test"
                              : resolveCountLabel(folder.count)}
                      </p>
                    </div>
                  </button>
                </div>
                <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-[#64748B] shrink-0">
                  {folder.count}
                </span>
              </div>
            </motion.div>
          )
        })}
        {entries.length === 0 && emptyHint ? (
          <div className="col-span-full rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center">
            <Folder className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
            <p className="text-sm font-medium text-[#64748B]">{emptyHint}</p>
            {onCreateFolder ? (
              <Button
                type="button"
                variant="outline"
                className="mt-4 gap-2 rounded-xl"
                disabled={creatingFolder}
                onClick={onCreateFolder}
              >
                {creatingFolder ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FolderPlus className="h-4 w-4" />
                )}
                {isAr ? "إضافة مجلد" : "Add folder"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
