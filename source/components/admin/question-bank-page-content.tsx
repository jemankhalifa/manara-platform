"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { Plus, Trash2, Loader2, ImageIcon, Pencil, Folder, ChevronLeft, FileDown, Archive, FolderPlus, Check, FolderInput, GripVertical, FolderUp } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useApi } from "@/hooks/use-api"
import { useMathapexHost } from "@/hooks/use-mathapex-host"
import { useStore } from "@/lib/store"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import type { PlatformUploadScope } from "@/lib/upload-platform-file"
import CourseLessonAssignFields, {
  formatAssignmentLabel,
  type CourseLessonAssignment,
  type CourseLessonAssignVariant,
} from "@/components/admin/course-lesson-assign"
import {
  emptyManualQuestion,
  serializeManualQuestion,
  deserializeManualQuestion,
  createManualQuestionDraftEntry,
  MathapexManualQuestionFields,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields"
import { QuestionBankQuestionFormSection } from "@/components/admin/question-bank-question-form-section"
import {
  BoundQuestionDragHandle,
  ReorderableQuestionItem,
  ReorderableQuestionList,
} from "@/components/admin/question-reorder"
import {
  downloadQuestionsCsv,
  questionBankItemToExportRow,
} from "@/lib/mathapex-export-questions"
import { QuestionExcelImportButton } from "@/components/admin/question-excel-import-button"
import { QuestionBulkImportModal } from "@/components/admin/question-bulk-import-modal"
import type { ParsedImportQuestion } from "@/lib/mathapex-import-questions"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_DIFFICULTIES,
  serializeAnswerExplanation,
  parseAnswerExplanation,
  type AnswerExplanation,
  type QuestionBankCategory,
} from "@/lib/answer-explanation"
import {
  buildFolderPathMap,
  countItemsForFolder,
  itemBelongsToFolderDirect,
  isItemUncategorized,
} from "@/lib/question-bank-folders"

const UNCATEGORIZED_FOLDER = "__uncategorized__"
const PARENT_DROP_KEY = "__parent_drop__"

const FOLDER_STYLES: Record<string, { bg: string; border: string; icon: string }> = {
  SAT: { bg: "bg-violet-50", border: "border-violet-200", icon: "text-violet-600" },
  EST1: { bg: "bg-blue-50", border: "border-blue-200", icon: "text-blue-600" },
  EST2: { bg: "bg-cyan-50", border: "border-cyan-200", icon: "text-cyan-600" },
  ACT1: { bg: "bg-emerald-50", border: "border-emerald-200", icon: "text-emerald-600" },
  ACT2: { bg: "bg-amber-50", border: "border-amber-200", icon: "text-amber-600" },
  [UNCATEGORIZED_FOLDER]: { bg: "bg-slate-50", border: "border-slate-200", icon: "text-slate-500" },
}

const FREE_FOLDER_PALETTE = [
  { bg: "bg-sky-50", border: "border-sky-200", icon: "text-sky-600" },
  { bg: "bg-teal-50", border: "border-teal-200", icon: "text-teal-600" },
  { bg: "bg-indigo-50", border: "border-indigo-200", icon: "text-indigo-600" },
  { bg: "bg-rose-50", border: "border-rose-200", icon: "text-rose-600" },
  { bg: "bg-lime-50", border: "border-lime-200", icon: "text-lime-600" },
]

function freeFolderStyle(key: string) {
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i) * (i + 1)) % FREE_FOLDER_PALETTE.length
  return FREE_FOLDER_PALETTE[hash] ?? FREE_FOLDER_PALETTE[0]
}

function isKnownCategory(cat?: string | null): cat is QuestionBankCategory {
  return !!cat && (QUESTION_BANK_CATEGORIES as readonly string[]).includes(cat)
}

export type QuestionBankFolderRow = {
  id: string
  name: string
  parentId?: string | null
  order?: number | null
  _count?: { items?: number; children?: number }
}

export type QuestionBankItemRow = {
  id: string
  question: string
  questionAr?: string
  type?: string
  category?: string | null
  difficulty?: string | null
  folderId?: string | null
  folder?: { id?: string; name?: string; parentId?: string | null } | null
  questionImageUrl?: string | null
  answerExplanation?: string | null
  options?: string
  order?: number | null
  courseId?: string | null
  lessonId?: string | null
  course?: { id?: string; title?: string; titleAr?: string } | null
  lesson?: { id?: string; title?: string; titleAr?: string } | null
}

export type QuestionBankCreatePayload = {
  question?: string
  questionAr?: string
  questionImageUrl?: string
  type?: string
  options: string
  correctAnswer?: string
  points?: number
  category?: string | null
  folderId?: string | null
  difficulty?: string
  answerExplanation?: string | null
  courseId?: string | null
  lessonId?: string | null
}

type QuestionBankPageContentProps = {
  fetchItems: () => Promise<{ success: boolean; data?: unknown; message?: string }>
  createItem: (data: QuestionBankCreatePayload) => Promise<{ success: boolean; message?: string }>
  updateItem: (id: string, data: QuestionBankCreatePayload) => Promise<{ success: boolean; message?: string }>
  deleteItem: (id: string) => Promise<{ success: boolean; message?: string }>
  reorderItems?: (
    category: string | null,
    itemIds: string[],
    folderId?: string | null,
  ) => Promise<{ success: boolean; message?: string }>
  fetchFolders?: () => Promise<{ success: boolean; data?: unknown; message?: string }>
  createFolder?: (data: {
    name: string
    parentId?: string | null
  }) => Promise<{ success: boolean; data?: unknown; message?: string }>
  updateFolder?: (
    id: string,
    data: { name?: string; parentId?: string | null; order?: number },
  ) => Promise<{ success: boolean; message?: string }>
  deleteFolder?: (id: string) => Promise<{ success: boolean; message?: string }>
  moveQuestionsToFolder?: (
    folderId: string | null,
    questionIds: string[],
  ) => Promise<{ success: boolean; message?: string }>
  assignVariant?: CourseLessonAssignVariant
}

function questionImageSrc(url?: string | null) {
  if (!url?.trim()) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

function flattenFolderOptions(
  folders: QuestionBankFolderRow[],
  parentId: string | null = null,
  depth = 0,
): Array<{ id: string; label: string; depth: number }> {
  const children = folders
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
  const out: Array<{ id: string; label: string; depth: number }> = []
  for (const child of children) {
    out.push({ id: child.id, label: `${"— ".repeat(depth)}${child.name}`, depth })
    out.push(...flattenFolderOptions(folders, child.id, depth + 1))
  }
  return out
}

function isFolderInsideTree(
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

export default function QuestionBankPageContent({
  fetchItems,
  createItem,
  updateItem,
  deleteItem,
  reorderItems,
  fetchFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  moveQuestionsToFolder,
  assignVariant = "admin",
}: QuestionBankPageContentProps) {
  const uploadScope: PlatformUploadScope = assignVariant === "admin" ? "admin" : "instructor"
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const isMathapex = useMathapexHost()
  const freeFolders = isMathapex && !!fetchFolders && !!createFolder
  const { showToast } = useStore()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { data, loading, refetch } = useApi(fetchItems)
  const {
    data: foldersData,
    loading: foldersLoading,
    refetch: refetchFolders,
  } = useApi(fetchFolders ?? (async () => ({ success: true, data: [] })), {
    immediate: freeFolders,
    deps: [freeFolders],
  })
  const basePath = pathname.split("?")[0]
  const folderParam = searchParams.get("folder")
  const selectedFolder = useMemo(() => {
    if (!folderParam) return null
    return folderParam === "uncategorized" ? UNCATEGORIZED_FOLDER : folderParam
  }, [folderParam])
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [form, setForm] = useState<ManualQuestionDraft>(emptyManualQuestion())
  const [draftEntries, setDraftEntries] = useState<
    Array<{ key: string; form: ManualQuestionDraft; answerExplanation: AnswerExplanation | null }>
  >([createManualQuestionDraftEntry()].map((e) => ({ ...e, answerExplanation: null })))
  const [category, setCategory] = useState<string>("")
  const [folderId, setFolderId] = useState<string>("")
  const [difficulty, setDifficulty] = useState<string>("medium")
  const [answerExplanation, setAnswerExplanation] = useState<AnswerExplanation | null>(null)
  const [assignment, setAssignment] = useState<CourseLessonAssignment>({ courseId: "", lessonId: "" })
  const [importingExcel, setImportingExcel] = useState(false)
  const [showBulkImport, setShowBulkImport] = useState(false)
  const [localItems, setLocalItems] = useState<QuestionBankItemRow[] | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [dragPayloadIds, setDragPayloadIds] = useState<string[] | null>(null)
  const [dragFolderId, setDragFolderId] = useState<string | null>(null)
  const dragFolderIdRef = useRef<string | null>(null)
  const FOLDER_DRAG_PREFIX = "qb-folder:"
  const [dropFolderKey, setDropFolderKey] = useState<string | null>(null)
  const [creatingFolder, setCreatingFolder] = useState(false)
  const reorderInFlight = useRef(false)
  const moveInFlight = useRef(false)

  const isEditing = editingId !== null

  const resetForm = () => {
    setForm(emptyManualQuestion())
    setDraftEntries([{ ...createManualQuestionDraftEntry(), answerExplanation: null }])
    setCategory("")
    setFolderId("")
    setDifficulty("medium")
    setAnswerExplanation(null)
    setAssignment({ courseId: "", lessonId: "" })
    setEditingId(null)
  }

  const addAnotherDraft = () => {
    setDraftEntries((prev) => [...prev, { ...createManualQuestionDraftEntry(), answerExplanation: null }])
  }

  const removeDraft = (key: string) => {
    setDraftEntries((prev) => (prev.length <= 1 ? prev : prev.filter((d) => d.key !== key)))
  }

  const updateDraft = (
    key: string,
    patch: Partial<{ form: ManualQuestionDraft; answerExplanation: AnswerExplanation | null }>,
  ) => {
    setDraftEntries((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)))
  }

  const openAddModal = (prefillCategory?: string, prefillFolderId?: string) => {
    resetForm()
    if (freeFolders) {
      if (prefillFolderId && prefillFolderId !== UNCATEGORIZED_FOLDER) {
        setFolderId(prefillFolderId)
      } else if (selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER) {
        setFolderId(selectedFolder)
      }
    } else if (prefillCategory && prefillCategory !== UNCATEGORIZED_FOLDER) {
      setCategory(prefillCategory)
    }
    setShowModal(true)
  }

  const openFolder = (folderKey: string) => {
    const param = folderKey === UNCATEGORIZED_FOLDER ? "uncategorized" : folderKey
    router.push(`${basePath}?folder=${encodeURIComponent(param)}`, { scroll: false })
  }

  const closeFolder = () => {
    router.replace(basePath, { scroll: false })
  }

  useEffect(() => {
    if (searchParams.get("add") !== "1") return
    const fp = searchParams.get("folder")
    const key = fp ? (fp === "uncategorized" ? UNCATEGORIZED_FOLDER : fp) : undefined
    if (freeFolders) {
      openAddModal(undefined, key && key !== UNCATEGORIZED_FOLDER ? key : undefined)
    } else {
      openAddModal(key && key !== UNCATEGORIZED_FOLDER ? key : undefined)
    }
    router.replace(fp ? `${basePath}?folder=${encodeURIComponent(fp)}` : basePath, { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, router, basePath, freeFolders])

  const openEditModal = (q: QuestionBankItemRow) => {
    setEditingId(q.id)
    setForm(deserializeManualQuestion(q))
    setCategory(q.category || "")
    setFolderId(q.folderId || q.folder?.id || "")
    setDifficulty(q.difficulty || "medium")
    setAnswerExplanation(parseAnswerExplanation(q.answerExplanation))
    setAssignment({
      courseId: q.courseId || q.course?.id || "",
      lessonId: q.lessonId || q.lesson?.id || "",
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    resetForm()
  }

  const list = Array.isArray(data) ? data : (data as { data?: unknown[] })?.data
  const fetchedItems = (list ?? []) as QuestionBankItemRow[]
  const foldersListRaw = Array.isArray(foldersData)
    ? foldersData
    : (foldersData as { data?: unknown[] })?.data
  const folders = (foldersListRaw ?? []) as QuestionBankFolderRow[]

  useEffect(() => {
    setLocalItems(null)
    setSelectedIds(new Set())
  }, [data, foldersData, selectedFolder])

  const items = localItems ?? fetchedItems

  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders])
  const folderPathMap = useMemo(() => buildFolderPathMap(folders), [folders])

  const folderOptions = useMemo(() => flattenFolderOptions(folders), [folders])

  const grouped = useMemo(() => {
    const map = new Map<string, QuestionBankItemRow[]>()
    for (const c of QUESTION_BANK_CATEGORIES) map.set(c, [])
    map.set(UNCATEGORIZED_FOLDER, [])
    for (const q of items) {
      const cat = q.category?.trim()
      if (isKnownCategory(cat)) {
        map.get(cat)!.push(q)
      } else {
        map.get(UNCATEGORIZED_FOLDER)!.push(q)
      }
    }
    for (const [key, arr] of map) {
      arr.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      map.set(key, arr)
    }
    return map
  }, [items])

  const freeFolderEntries = useMemo(() => {
    if (!freeFolders) return []
    const parentId =
      selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : null
    const childFolders = folders
      .filter((f) => (f.parentId ?? null) === parentId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
    const entries = childFolders.map((f) => {
      const treeCount = countItemsForFolder(f.id, items, folderPathMap, folders)
      return {
        key: f.id,
        label: f.name,
        count: treeCount,
        style: freeFolderStyle(f.id),
      }
    })
    if (!selectedFolder) {
      const uncategorizedCount = items.filter((q) =>
        isItemUncategorized(q, folders, folderPathMap),
      ).length
      if (uncategorizedCount > 0) {
        entries.push({
          key: UNCATEGORIZED_FOLDER,
          label: isAr ? "غير مصنف" : "Uncategorized",
          count: uncategorizedCount,
          style: FOLDER_STYLES[UNCATEGORIZED_FOLDER],
        })
      }
    }
    return entries
  }, [freeFolders, folders, items, selectedFolder, isAr, folderPathMap])

  const folderEntries = useMemo(() => {
    const entries = QUESTION_BANK_CATEGORIES.map((c) => ({
      key: c,
      label: c,
      count: grouped.get(c)?.length ?? 0,
      style: FOLDER_STYLES[c],
    }))
    const uncategorizedCount = grouped.get(UNCATEGORIZED_FOLDER)?.length ?? 0
    if (uncategorizedCount > 0) {
      entries.push({
        key: UNCATEGORIZED_FOLDER,
        label: isAr ? "غير مصنف" : "Uncategorized",
        count: uncategorizedCount,
        style: FOLDER_STYLES[UNCATEGORIZED_FOLDER],
      })
    }
    return entries
  }, [grouped, isAr])

  const activeFolderQuestions = useMemo(() => {
    if (!selectedFolder) return []
    if (freeFolders) {
      if (selectedFolder === UNCATEGORIZED_FOLDER) {
        return items
          .filter((q) => isItemUncategorized(q, folders, folderPathMap))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      }
      return items
        .filter((q) => itemBelongsToFolderDirect(q, selectedFolder, folderPathMap, folders))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    }
    return grouped.get(selectedFolder) ?? []
  }, [selectedFolder, freeFolders, items, grouped, folders, folderPathMap])

  const currentFolderMeta =
    freeFolders && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER
      ? folderById.get(selectedFolder)
      : null

  const folderLabel = freeFolders
    ? selectedFolder === UNCATEGORIZED_FOLDER
      ? isAr
        ? "غير مصنف"
        : "Uncategorized"
      : currentFolderMeta?.name || selectedFolder || ""
    : selectedFolder === UNCATEGORIZED_FOLDER
      ? isAr
        ? "غير مصنف"
        : "Uncategorized"
      : selectedFolder || ""

  const categoryLocked =
    !isEditing &&
    !!selectedFolder &&
    selectedFolder !== UNCATEGORIZED_FOLDER &&
    showModal

  const categoryRequired = !isEditing && !categoryLocked && showModal && !freeFolders
  const folderRequired = freeFolders && !isEditing && !categoryLocked && showModal

  const goBackFolder = () => {
    if (freeFolders && currentFolderMeta?.parentId) {
      openFolder(currentFolderMeta.parentId)
      return
    }
    closeFolder()
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAllVisible = () => {
    setSelectedIds(new Set(activeFolderQuestions.map((q) => q.id)))
  }

  const handleMoveQuestions = async (questionIds: string[], targetFolderId: string) => {
    if (!moveQuestionsToFolder || questionIds.length === 0) return
    if (moveInFlight.current) return
    const dest = targetFolderId === UNCATEGORIZED_FOLDER ? null : targetFolderId
    // No-op if dropping into the folder they already live in
    if (dest && selectedFolder && dest === selectedFolder) {
      showToast(isAr ? "الأسئلة موجودة بالفعل في هذا المجلد" : "Questions are already in this folder", "error")
      return
    }
    moveInFlight.current = true
    try {
      const res = await moveQuestionsToFolder(dest, questionIds)
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل النقل" : "Move failed"), "error")
        return
      }
      showToast(
        isAr
          ? `تم نقل ${questionIds.length} سؤال`
          : `Moved ${questionIds.length} question${questionIds.length === 1 ? "" : "s"}`,
        "success",
      )
      setSelectedIds(new Set())
      setDragPayloadIds(null)
      setDropFolderKey(null)
      await Promise.all([refetch(), refetchFolders()])
    } catch {
      showToast(isAr ? "فشل النقل" : "Move failed", "error")
    } finally {
      moveInFlight.current = false
    }
  }

  const handleMoveSelected = async (targetFolderId: string) => {
    await handleMoveQuestions([...selectedIds], targetFolderId)
  }

  const handleMoveFolder = async (folderId: string, targetParentId: string | null) => {
    if (!updateFolder || folderId === UNCATEGORIZED_FOLDER) return
    const dragged = folders.find((f) => f.id === folderId)
    const currentParentId = dragged?.parentId ?? null
    if (currentParentId === targetParentId) {
      showToast(
        isAr ? "المجلد موجود بالفعل في هذا المستوى" : "Folder is already at this level",
        "error",
      )
      return
    }
    if (targetParentId && isFolderInsideTree(folders, targetParentId, folderId)) {
      showToast(
        isAr ? "لا يمكن نقل المجلد داخل نفسه أو داخل مجلد فرعي" : "Cannot move folder into itself or a subfolder",
        "error",
      )
      return
    }
    try {
      const res = await updateFolder(folderId, { parentId: targetParentId })
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل نقل المجلد" : "Failed to move folder"), "error")
        return
      }
      showToast(isAr ? "تم نقل المجلد" : "Folder moved", "success")
      setDragFolderId(null)
      setDropFolderKey(null)
      await refetchFolders()
    } catch {
      showToast(isAr ? "فشل نقل المجلد" : "Failed to move folder", "error")
    }
  }

  const parseDragQuestionIds = (e: React.DragEvent): string[] => {
    try {
      const raw =
        e.dataTransfer.getData("application/x-question-bank-ids") ||
        e.dataTransfer.getData("text/plain")
      if (!raw) return dragPayloadIds ?? []
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean)
      if (typeof parsed === "string" && parsed) return [parsed]
    } catch {
      /* ignore */
    }
    return dragPayloadIds ?? []
  }

  const onQuestionDragStart = (e: React.DragEvent, questionId: string) => {
    if (!freeFolders || !moveQuestionsToFolder) {
      e.preventDefault()
      return
    }
    const ids =
      selectedIds.has(questionId) && selectedIds.size > 0 ? [...selectedIds] : [questionId]
    setDragPayloadIds(ids)
    e.dataTransfer.setData("application/x-question-bank-ids", JSON.stringify(ids))
    e.dataTransfer.setData("text/plain", JSON.stringify(ids))
    e.dataTransfer.effectAllowed = "move"
  }

  const onQuestionDragEnd = () => {
    setDragPayloadIds(null)
    setDropFolderKey(null)
  }

  const onFolderDragOver = (e: React.DragEvent, folderKey: string) => {
    if (!freeFolders) return
    const types = [...e.dataTransfer.types]
    const hasFolderMime = types.includes("application/x-question-bank-folder-id")
    const hasFolderDrag = Boolean(dragFolderIdRef.current) || Boolean(dragFolderId) || hasFolderMime
    const hasQuestionMime = types.includes("application/x-question-bank-ids")
    const hasQuestionDrag =
      Boolean(dragPayloadIds?.length) ||
      hasQuestionMime ||
      // Only treat text/plain as question drag when we are not dragging a folder.
      (!hasFolderDrag && types.includes("text/plain"))
    if (!hasQuestionDrag && !hasFolderDrag) return
    if (folderKey === UNCATEGORIZED_FOLDER && hasFolderDrag) return
    if (folderKey === PARENT_DROP_KEY && !hasFolderDrag) return
    if (hasFolderDrag && dragFolderIdRef.current && folderKey === dragFolderIdRef.current) return
    if (!moveQuestionsToFolder && hasQuestionDrag && !hasFolderDrag) return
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
    return (
      dragFolderIdRef.current ||
      dragFolderId ||
      fromMime ||
      fromPrefix ||
      ""
    )
  }

  const onFolderDrop = async (e: React.DragEvent, folderKey: string) => {
    e.preventDefault()
    e.stopPropagation()
    const draggedFolderId = resolveDraggedFolderId(e)
    if (draggedFolderId && updateFolder) {
      setDropFolderKey(null)
      dragFolderIdRef.current = null
      setDragFolderId(null)
      if (folderKey === PARENT_DROP_KEY) {
        await handleMoveFolder(draggedFolderId, currentFolderMeta?.parentId ?? null)
        return
      }
      if (folderKey !== UNCATEGORIZED_FOLDER && draggedFolderId !== folderKey) {
        await handleMoveFolder(draggedFolderId, folderKey)
        return
      }
      return
    }
    const ids = parseDragQuestionIds(e)
    setDropFolderKey(null)
    setDragPayloadIds(null)
    if (!ids.length) return
    await handleMoveQuestions(ids, folderKey)
  }

  const onFolderDragStart = (e: React.DragEvent, folderKey: string) => {
    if (!updateFolder || folderKey === UNCATEGORIZED_FOLDER) {
      e.preventDefault()
      return
    }
    e.stopPropagation()
    // Ref first — React setState during dragstart re-renders and can cancel HTML5 DnD.
    dragFolderIdRef.current = folderKey
    setDragPayloadIds(null)
    e.dataTransfer.setData("application/x-question-bank-folder-id", folderKey)
    e.dataTransfer.setData("text/plain", `${FOLDER_DRAG_PREFIX}${folderKey}`)
    e.dataTransfer.effectAllowed = "move"
    const card = (e.currentTarget as HTMLElement).closest("[data-folder-tile]") as HTMLElement | null
    if (card) e.dataTransfer.setDragImage(card, 24, 24)
    // Defer highlight update so the drag source is not remounted mid-start.
    requestAnimationFrame(() => setDragFolderId(folderKey))
  }

  const onFolderDragEnd = () => {
    dragFolderIdRef.current = null
    setDragFolderId(null)
    setDropFolderKey(null)
  }

  const handleAddFolder = async () => {
    if (!createFolder) return
    const name = window.prompt(isAr ? "اسم المجلد الجديد" : "New folder name")?.trim()
    if (!name) return
    const parentId =
      selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : null
    setCreatingFolder(true)
    try {
      const res = await createFolder({ name, parentId })
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل إنشاء المجلد" : "Failed to create folder"), "error")
        return
      }
      const created = (res.data ?? res) as QuestionBankFolderRow
      const newId = created?.id
      if (newId && selectedIds.size > 0 && moveQuestionsToFolder) {
        const moveRes = await moveQuestionsToFolder(newId, [...selectedIds])
        if (!moveRes.success) {
          showToast(
            moveRes.message || (isAr ? "تم إنشاء المجلد لكن فشل النقل" : "Folder created but move failed"),
            "error",
          )
        } else {
          setSelectedIds(new Set())
        }
      }
      showToast(isAr ? "تم إنشاء المجلد" : "Folder created", "success")
      await Promise.all([refetchFolders(), refetch()])
      if (newId) openFolder(newId)
    } catch {
      showToast(isAr ? "فشل إنشاء المجلد" : "Failed to create folder", "error")
    } finally {
      setCreatingFolder(false)
    }
  }

  const handleDeleteFolder = async () => {
    if (!deleteFolder || !currentFolderMeta) return
    if (
      !window.confirm(
        isAr
          ? "حذف هذا المجلد؟ سيتم نقل المجلدات الفرعية والأسئلة للمستوى الأعلى."
          : "Delete this folder? Child folders and questions will move up.",
      )
    ) {
      return
    }
    try {
      const res = await deleteFolder(currentFolderMeta.id)
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
        return
      }
      showToast(isAr ? "تم حذف المجلد" : "Folder deleted", "success")
      goBackFolder()
      refetchFolders()
      refetch()
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    }
  }

  const validateSerializedQuestion = (
    serialized: ReturnType<typeof serializeManualQuestion>,
    draft: ManualQuestionDraft,
  ) => {
    if (!serialized) {
      if (draft.questionMode === "image" && !draft.questionImageUrl.trim()) {
        showToast(isAr ? "ارفع صورة السؤال أو أدخل رابطها" : "Upload a question image or enter its URL", "error")
      } else if (draft.type === "short_answer" && !draft.correctAnswerText.trim()) {
        showToast(isAr ? "أدخل الإجابة الصحيحة" : "Enter the correct answer", "error")
      } else if (
        draft.type === "multiple_short_answer" &&
        !(draft.acceptedAnswers || []).some((a) => a.trim())
      ) {
        showToast(isAr ? "أدخل إجابة مقبولة واحدة على الأقل" : "Enter at least one accepted answer", "error")
      } else if (draft.type === "multiple_choice" && draft.questionMode === "text") {
        showToast(isAr ? "أدخل نص السؤال وخيارين على الأقل" : "Enter question text and at least two options", "error")
      } else if (draft.type === "multiple_choice" && !draft.options.some((o) => o.isCorrect)) {
        showToast(isAr ? "حدد الإجابة الصحيحة" : "Mark the correct answer", "error")
      } else {
        showToast(isAr ? "أكمل بيانات السؤال" : "Complete question fields", "error")
      }
      return false
    }
    if (draft.questionMode === "image" && !draft.questionImageUrl.trim()) {
      showToast(isAr ? "ارفع صورة السؤال أو أدخل رابطها" : "Upload a question image or enter its URL", "error")
      return false
    }
    return true
  }

  const handleExcelImport = async (rows: ParsedImportQuestion[]) => {
    const folderCategory =
      !freeFolders && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined
    const importFolderId =
      freeFolders && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined
    setImportingExcel(true)
    try {
      let saved = 0
      for (const row of rows) {
        const payload: QuestionBankCreatePayload = {
          question: row.question,
          questionAr: row.questionAr,
          type: row.type,
          options: row.options,
          correctAnswer: row.correctAnswer,
          points: row.points,
          category: row.category || folderCategory || undefined,
          folderId: importFolderId || null,
          difficulty: row.difficulty || "medium",
          answerExplanation: null,
          courseId: null,
          lessonId: null,
        }
        const res = await createItem(payload)
        if (!res.success) {
          throw new Error(res.message || (isAr ? `فشل السطر ${row.rowNumber}` : `Row ${row.rowNumber} failed`))
        }
        saved += 1
      }
      showToast(
        isAr ? `تم استيراد ${saved} سؤال إلى المجلد` : `Imported ${saved} questions into folder`,
        "success",
      )
      refetch()
      if (freeFolders) refetchFolders()
    } finally {
      setImportingExcel(false)
    }
  }

  const handleSave = async () => {
    const resolvedFolderId = freeFolders
      ? categoryLocked
        ? selectedFolder!
        : folderId.trim()
      : null
    const resolvedCategory = freeFolders
      ? undefined
      : categoryLocked
        ? selectedFolder!
        : category.trim()

    if (folderRequired && !resolvedFolderId) {
      showToast(isAr ? "اختر المجلد لحفظ السؤال" : "Select a folder to save the question", "error")
      return
    }
    if (categoryRequired && !resolvedCategory) {
      showToast(isAr ? "اختر التصنيف (المجلد) لحفظ السؤال" : "Select a category (folder) to save the question", "error")
      return
    }

    if (isEditing) {
      const serialized = serializeManualQuestion(form)
      if (!validateSerializedQuestion(serialized, form)) return
      const payload: QuestionBankCreatePayload = {
        ...serialized!,
        category: freeFolders ? undefined : resolvedCategory || null,
        folderId: freeFolders ? resolvedFolderId || null : undefined,
        difficulty,
        answerExplanation: serializeAnswerExplanation(answerExplanation),
        courseId: assignment.courseId || null,
        lessonId: assignment.lessonId || null,
      }
      setSaving(true)
      try {
        const res = await updateItem(editingId!, payload)
        if (!res.success) {
          showToast(res.message || (isAr ? "فشل في تحديث السؤال" : "Failed to update question"), "error")
          return
        }
        showToast(isAr ? "تم التحديث" : "Updated", "success")
        closeModal()
        refetch()
        if (freeFolders) refetchFolders()
      } catch {
        showToast(isAr ? "فشل في تحديث السؤال" : "Failed to update question", "error")
      } finally {
        setSaving(false)
      }
      return
    }

    const entriesToSave = draftEntries
      .map((entry) => ({ entry, serialized: serializeManualQuestion(entry.form) }))
      .filter((item) => item.serialized !== null)

    if (entriesToSave.length === 0) {
      validateSerializedQuestion(null, draftEntries[0]?.form ?? emptyManualQuestion())
      return
    }

    setSaving(true)
    try {
      let savedCount = 0
      for (const { entry, serialized } of entriesToSave) {
        const payload: QuestionBankCreatePayload = {
          ...serialized!,
          category: freeFolders ? undefined : resolvedCategory || null,
          folderId: freeFolders ? resolvedFolderId || null : undefined,
          difficulty,
          answerExplanation: serializeAnswerExplanation(entry.answerExplanation),
          courseId: assignment.courseId || null,
          lessonId: assignment.lessonId || null,
        }
        const res = await createItem(payload)
        if (!res.success) {
          showToast(
            res.message ||
              (isAr ? `فشل في إضافة السؤال ${savedCount + 1}` : `Failed to add question ${savedCount + 1}`),
            "error",
          )
          if (savedCount > 0) refetch()
          return
        }
        savedCount += 1
      }
      showToast(
        isAr
          ? savedCount === 1
            ? "تمت الإضافة"
            : `تمت إضافة ${savedCount} أسئلة`
          : savedCount === 1
            ? "Added"
            : `Added ${savedCount} questions`,
        "success",
      )
      closeModal()
      refetch()
      if (freeFolders) refetchFolders()
    } catch {
      showToast(isAr ? "فشل في إضافة السؤال" : "Failed to add question", "error")
    } finally {
      setSaving(false)
    }
  }

  const requestDelete = (id: string) => {
    setDeleteTargetId(id)
  }

  const handleDelete = async () => {
    if (!deleteTargetId) return
    const id = deleteTargetId
    setDeletingId(id)
    try {
      const res = await deleteItem(id)
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
        return
      }
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      setDeleteTargetId(null)
      refetch()
      if (freeFolders) refetchFolders()
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const parseOpts = (o: string | undefined) => {
    if (!o) return []
    try {
      const arr = JSON.parse(o) as Array<{ id?: string; text?: string; textAr?: string; isCorrect?: boolean }>
      return Array.isArray(arr) ? arr : []
    } catch {
      return []
    }
  }

  const handleReorderFolder = async (nextIds: string[]) => {
    if (!selectedFolder || !reorderItems) return
    const prev = items
    const categoryKey = freeFolders
      ? null
      : selectedFolder === UNCATEGORIZED_FOLDER
        ? null
        : selectedFolder
    const reorderFolderId = freeFolders
      ? selectedFolder === UNCATEGORIZED_FOLDER
        ? "__uncategorized__"
        : selectedFolder
      : undefined
    const byId = new Map(items.map((q) => [q.id, q]))
    const reordered = nextIds.map((id, index) => ({ ...byId.get(id)!, order: index }))
    const others = items.filter((q) => !nextIds.includes(q.id))
    setLocalItems([...others, ...reordered])
    if (reorderInFlight.current) return
    reorderInFlight.current = true
    try {
      const res = await reorderItems(categoryKey, nextIds, reorderFolderId)
      if (!res.success) {
        setLocalItems(prev)
        showToast(res.message || (isAr ? "فشل إعادة الترتيب" : "Reorder failed"), "error")
      }
    } catch {
      setLocalItems(prev)
      showToast(isAr ? "فشل إعادة الترتيب" : "Reorder failed", "error")
    } finally {
      reorderInFlight.current = false
    }
  }

  if (loading || (freeFolders && foldersLoading && !folders.length && !items.length)) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const renderQuestionRow = (
    q: QuestionBankItemRow,
    dragControls?: ReturnType<typeof import("framer-motion").useDragControls>,
  ) => {
    const opts = parseOpts(q.options)
    const correctId = opts.find((o) => o.isCorrect)?.id
    const qImg = questionImageSrc(q.questionImageUrl)
    const explanation = parseAnswerExplanation(q.answerExplanation)
    const explanationImg = explanation?.mode === "image" ? questionImageSrc(explanation.url) : ""

    return (
      <div
        className={`flex items-start justify-between gap-3 p-4 hover:bg-[#F8FAFC] ${
          dragPayloadIds?.includes(q.id) ? "opacity-60 bg-primary/5" : ""
        }`}
        draggable={Boolean(freeFolders && moveQuestionsToFolder)}
        onDragStart={(e) => onQuestionDragStart(e, q.id)}
        onDragEnd={onQuestionDragEnd}
      >
        <div className="flex flex-1 min-w-0 gap-3">
          {freeFolders ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                toggleSelect(q.id)
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                selectedIds.has(q.id) ? "border-primary bg-primary" : "border-slate-300"
              }`}
              title={isAr ? "تحديد للنقل الجماعي" : "Select for bulk move"}
            >
              {selectedIds.has(q.id) ? <Check className="h-2.5 w-2.5 text-white" /> : null}
            </button>
          ) : null}
          {dragControls ? <BoundQuestionDragHandle dragControls={dragControls} isAr={isAr} /> : null}
          {qImg ? (
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <Image src={qImg} alt="" fill className="object-contain" unoptimized />
            </div>
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-[#CBD5E1]">
              <ImageIcon className="h-5 w-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#0F172A]">{q.questionAr || q.question}</p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {q.difficulty ? (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 capitalize">
                  {q.difficulty}
                </span>
              ) : null}
            </div>
            <p className="text-[11px] text-primary/80 mt-0.5 font-medium">{formatAssignmentLabel(q, isAr)}</p>
            {opts.length > 0 && (
              <p className="text-xs text-[#64748B] mt-1">
                {opts
                  .map((o) => (String(o.id) === correctId ? `✓ ${o.textAr || o.text}` : `  ${o.textAr || o.text}`))
                  .join(" | ")}
              </p>
            )}
            {explanationImg ? (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[10px] font-semibold text-[#94A3B8]">{isAr ? "شرح:" : "Explanation:"}</span>
                <div className="relative h-10 w-10 overflow-hidden rounded border border-[#E2E8F0] bg-white">
                  <Image src={explanationImg} alt="" fill className="object-contain" unoptimized />
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1" draggable={false} onDragStart={(e) => e.preventDefault()}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              openEditModal(q)
            }}
            className="p-2 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] hover:text-primary"
            title={isAr ? "تعديل" : "Edit"}
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              requestDelete(q.id)
            }}
            disabled={deletingId === q.id}
            className="p-2 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
            title={isAr ? "حذف" : "Delete"}
          >
            {deletingId === q.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    )
  }

  const tileEntries = freeFolders ? freeFolderEntries : folderEntries
  const showQuestionsList = !!selectedFolder

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <div className="min-w-0">
          {selectedFolder ? (
            <button
              type="button"
              onClick={goBackFolder}
              className="mb-2 flex items-center gap-1 text-sm font-medium text-[#64748B] hover:text-primary"
            >
              <ChevronLeft className="h-4 w-4" />
              {isAr ? "العودة للمجلدات" : "Back to folders"}
            </button>
          ) : null}
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {selectedFolder
              ? `${isAr ? "بنك الأسئلة" : "Question Bank"} / ${folderLabel}`
              : isAr
                ? "بنك الأسئلة"
                : "Question Bank"}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            {selectedFolder
              ? isAr
                ? `أسئلة ${folderLabel}`
                : `Questions in ${folderLabel}`
              : isAr
                ? freeFolders
                  ? "أنشئ مجلدات حرة لإدارة الأسئلة"
                  : "اختر مجلد التصنيف لعرض الأسئلة وإدارتها"
                : freeFolders
                  ? "Create free folders to organize questions"
                  : "Pick a category folder to view and manage questions"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {freeFolders ? (
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              disabled={creatingFolder}
              onClick={handleAddFolder}
            >
              {creatingFolder ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderPlus className="w-4 h-4" />}
              {isAr ? "إضافة مجلد" : "Add folder"}
            </Button>
          ) : null}
          {freeFolders && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER && deleteFolder ? (
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl text-red-600"
              onClick={handleDeleteFolder}
            >
              <Trash2 className="w-4 h-4" />
              {isAr ? "حذف المجلد" : "Delete folder"}
            </Button>
          ) : null}
          {selectedFolder && activeFolderQuestions.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              onClick={() => {
                const rows = activeFolderQuestions.map((q) => questionBankItemToExportRow(q))
                downloadQuestionsCsv(
                  `question-bank-${selectedFolder === UNCATEGORIZED_FOLDER ? "uncategorized" : selectedFolder}.csv`,
                  rows,
                )
              }}
            >
              <FileDown className="w-4 h-4" />
              {isAr ? "تصدير Excel" : "Export Excel"}
            </Button>
          ) : null}
          {!selectedFolder && items.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              onClick={() => {
                downloadQuestionsCsv(
                  "question-bank-all.csv",
                  items.map((q) => questionBankItemToExportRow(q)),
                )
              }}
            >
              <FileDown className="w-4 h-4" />
              {isAr ? "تصدير الكل Excel" : "Export all Excel"}
            </Button>
          ) : null}
          {selectedFolder ? (
            <QuestionExcelImportButton
              isAr={isAr}
              defaultCategory={
                !freeFolders && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined
              }
              disabled={importingExcel}
              templateFilename={
                selectedFolder !== UNCATEGORIZED_FOLDER
                  ? `questions-${selectedFolder}-template.csv`
                  : "mathapex-questions-template.csv"
              }
              onImport={handleExcelImport}
              onError={(msg) => showToast(msg, "error")}
            />
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="gap-2 rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50"
            onClick={() => setShowBulkImport(true)}
          >
            <Archive className="w-4 h-4" />
            {isAr ? "استيراد جماعي + صور" : "Bulk import + images"}
          </Button>
          <Button
            onClick={() =>
              freeFolders
                ? openAddModal(
                    undefined,
                    selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined,
                  )
                : openAddModal(
                    selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined,
                  )
            }
            className="gap-2 rounded-xl bg-primary"
          >
            <Plus className="w-4 h-4" /> {isAr ? "إضافة سؤال" : "Add Question"}
          </Button>
        </div>
      </div>

      {freeFolders && selectedFolder && activeFolderQuestions.length > 0 && moveQuestionsToFolder ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <FolderInput className="h-4 w-4 text-primary shrink-0" />
          <span className="text-sm font-semibold text-[#0F172A]">
            {isAr ? "نقل جماعي" : "Bulk move"}
          </span>
          <span className="text-xs text-[#64748B]">
            {selectedIds.size > 0
              ? isAr
                ? `${selectedIds.size} محدد`
                : `${selectedIds.size} selected`
              : isAr
                ? "حدد أسئلة أو اسحبها إلى مجلد فرعي"
                : "Select questions or drag onto a subfolder"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={selectAllVisible}
          >
            {isAr ? "تحديد الكل" : "Select all"}
          </Button>
          <select
            className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm disabled:opacity-50"
            defaultValue=""
            disabled={selectedIds.size === 0}
            onChange={(e) => {
              const v = e.target.value
              if (!v) return
              void handleMoveSelected(v)
              e.target.value = ""
            }}
          >
            <option value="">{isAr ? "نقل إلى مجلد…" : "Move to folder…"}</option>
            <option value={UNCATEGORIZED_FOLDER}>{isAr ? "غير مصنف" : "Uncategorized"}</option>
            {folderOptions
              .filter((opt) => opt.id !== selectedFolder)
              .map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
          </select>
          {selectedIds.size > 0 ? (
            <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => setSelectedIds(new Set())}>
              {isAr ? "إلغاء التحديد" : "Clear"}
            </Button>
          ) : null}
        </div>
      ) : null}

      {freeFolders && selectedIds.size > 0 && !(selectedFolder && activeFolderQuestions.length > 0) ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <span className="text-sm font-medium text-[#0F172A]">
            {selectedIds.size} {isAr ? "محدد" : "selected"}
          </span>
          <select
            className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
            defaultValue=""
            onChange={(e) => {
              const v = e.target.value
              if (!v) return
              void handleMoveSelected(v)
              e.target.value = ""
            }}
          >
            <option value="">{isAr ? "نقل إلى مجلد…" : "Move to folder…"}</option>
            <option value={UNCATEGORIZED_FOLDER}>{isAr ? "غير مصنف" : "Uncategorized"}</option>
            {folderOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => setSelectedIds(new Set())}>
            {isAr ? "إلغاء التحديد" : "Clear"}
          </Button>
        </div>
      ) : null}

      {(!selectedFolder || (freeFolders && freeFolderEntries.length > 0 && selectedFolder !== UNCATEGORIZED_FOLDER)) &&
      (!selectedFolder || freeFolders) ? (
        <div className="space-y-3">
          {freeFolders && selectedFolder && freeFolderEntries.length > 0 && (moveQuestionsToFolder || updateFolder) ? (
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "اسحب المجلد وأفلته داخل مجلد آخر للتداخل، أو في المنطقة العلوية لنقله للمستوى الأعلى."
                : "Drag a folder onto another to nest it, or onto the top zone to move it up one level."}
            </p>
          ) : null}
          {freeFolders && updateFolder && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? (
            <div
              onDragOver={(e) => onFolderDragOver(e, PARENT_DROP_KEY)}
              onDragLeave={(e) => onFolderDragLeave(e, PARENT_DROP_KEY)}
              onDrop={(e) => void onFolderDrop(e, PARENT_DROP_KEY)}
              className={`rounded-xl border-2 border-dashed px-4 py-3 text-center text-sm transition-all ${
                dropFolderKey === PARENT_DROP_KEY
                  ? "border-primary bg-primary/10 text-primary"
                  : dragFolderId
                    ? "border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]"
                    : "border-transparent py-0 opacity-0 pointer-events-none h-0 overflow-hidden"
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <FolderUp className="h-4 w-4 shrink-0" />
                {dropFolderKey === PARENT_DROP_KEY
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
            {(selectedFolder && freeFolders ? freeFolderEntries : tileEntries).map((folder) => {
              const isDropTarget = dropFolderKey === folder.key
              const isFolderDragging = Boolean(dragFolderId)
              const isQuestionDragging = Boolean(dragPayloadIds?.length)
              const canDragFolder =
                freeFolders && updateFolder && folder.key !== UNCATEGORIZED_FOLDER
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
                        onClick={() => openFolder(folder.key)}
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
                                : isDropTarget && isQuestionDragging
                                  ? isAr
                                    ? "أفلت هنا للنقل"
                                    : "Drop here to move"
                                  : folder.count === 0
                                    ? isAr
                                      ? "لا توجد أسئلة بعد"
                                      : "No questions yet"
                                    : isAr
                                      ? `${folder.count} سؤال`
                                      : `${folder.count} question${folder.count === 1 ? "" : "s"}`}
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
            {freeFolders && !selectedFolder && tileEntries.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center">
                <Folder className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
                <p className="text-sm font-medium text-[#64748B]">
                  {isAr ? "لا توجد مجلدات بعد — أنشئ مجلدًا للبدء" : "No folders yet — create one to get started"}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 gap-2 rounded-xl"
                  disabled={creatingFolder}
                  onClick={handleAddFolder}
                >
                  {creatingFolder ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderPlus className="w-4 h-4" />}
                  {isAr ? "إضافة مجلد" : "Add folder"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showQuestionsList ? (
        activeFolderQuestions.length === 0 && !(freeFolders && freeFolderEntries.length > 0) ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center"
          >
            <Folder className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
            <p className="text-sm font-medium text-[#64748B]">
              {isAr ? `لا توجد أسئلة في ${folderLabel}` : `No questions in ${folderLabel}`}
            </p>
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              {freeFolders ? (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 rounded-xl"
                  disabled={creatingFolder}
                  onClick={handleAddFolder}
                >
                  <FolderPlus className="w-4 h-4" />
                  {isAr ? "إضافة مجلد" : "Add folder"}
                </Button>
              ) : null}
              <QuestionExcelImportButton
                isAr={isAr}
                defaultCategory={
                  !freeFolders && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder ?? undefined : undefined
                }
                disabled={importingExcel}
                variant="outline"
                templateFilename={
                  selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER
                    ? `questions-${selectedFolder}-sample.csv`
                    : "mathapex-questions-sample.csv"
                }
                onImport={handleExcelImport}
                onError={(msg) => showToast(msg, "error")}
              />
              <Button
                onClick={() =>
                  freeFolders
                    ? openAddModal(
                        undefined,
                        selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder ?? undefined : undefined,
                      )
                    : openAddModal(selectedFolder ?? undefined)
                }
                className="gap-2 rounded-xl bg-primary"
              >
                <Plus className="w-4 h-4" /> {isAr ? "إضافة سؤال" : "Add Question"}
              </Button>
            </div>
          </motion.div>
        ) : activeFolderQuestions.length > 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <ReorderableQuestionList
              values={activeFolderQuestions.map((q) => q.id)}
              onReorder={handleReorderFolder}
              disabled={!reorderItems || activeFolderQuestions.length < 2}
              className="divide-y divide-[#E2E8F0]"
            >
              {activeFolderQuestions.map((q) =>
                reorderItems && activeFolderQuestions.length > 1 ? (
                  <ReorderableQuestionItem key={q.id} value={q.id}>
                    {(dragControls) => renderQuestionRow(q, dragControls)}
                  </ReorderableQuestionItem>
                ) : (
                  <div key={q.id}>{renderQuestionRow(q)}</div>
                ),
              )}
            </ReorderableQuestionList>
          </div>
        ) : null
      ) : null}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6"
          >
            <h3 className="text-lg font-bold mb-4">
              {isEditing ? (isAr ? "تعديل سؤال" : "Edit Question") : isAr ? "إضافة سؤال" : "Add Question"}
            </h3>
            <div className="space-y-4">
              {isEditing ? (
                <QuestionBankQuestionFormSection
                  category={categoryLocked && !freeFolders ? selectedFolder! : category}
                  folderId={categoryLocked && freeFolders ? selectedFolder! : folderId}
                  difficulty={difficulty}
                  onCategoryChange={setCategory}
                  onFolderIdChange={setFolderId}
                  onDifficultyChange={setDifficulty}
                  form={form}
                  onFormChange={setForm}
                  answerExplanation={answerExplanation}
                  onAnswerExplanationChange={setAnswerExplanation}
                  isAr={isAr}
                  uploadScope={uploadScope}
                  categoryLocked={categoryLocked}
                  categoryRequired={categoryRequired || folderRequired}
                  freeFolderMode={freeFolders}
                  folderOptions={folderOptions}
                />
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium block mb-2">
                        {isAr ? "المجلد" : "Folder"}
                        {categoryLocked
                          ? isAr
                            ? " (المجلد الحالي)"
                            : " (current folder)"
                          : folderRequired || categoryRequired
                            ? isAr
                              ? " (مطلوب)"
                              : " (required)"
                            : isAr
                              ? " (اختياري)"
                              : " (optional)"}
                      </label>
                      {freeFolders ? (
                        <select
                          value={categoryLocked ? selectedFolder! : folderId}
                          onChange={(e) => setFolderId(e.target.value)}
                          disabled={categoryLocked}
                          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
                        >
                          <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                          {folderOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={categoryLocked ? selectedFolder! : category}
                          onChange={(e) => setCategory(e.target.value)}
                          disabled={categoryLocked}
                          className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
                        >
                          <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                          {QUESTION_BANK_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium block mb-2">{isAr ? "المستوى" : "Difficulty"}</label>
                      <div className="flex gap-2">
                        {QUESTION_BANK_DIFFICULTIES.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDifficulty(d)}
                            className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                              difficulty === d ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0]"
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {draftEntries.map((entry, index) => (
                    <div
                      key={entry.key}
                      className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/40 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#0F172A]">
                          {isAr ? `سؤال ${index + 1}` : `Question ${index + 1}`}
                        </h4>
                        {draftEntries.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeDraft(entry.key)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                            title={isAr ? "حذف هذا السؤال" : "Remove this question"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                      <MathapexManualQuestionFields
                        value={entry.form}
                        onChange={(next) => updateDraft(entry.key, { form: next })}
                        isAr={isAr}
                        uploadScope={uploadScope}
                      />
                      <AnswerExplanationFields
                        value={entry.answerExplanation}
                        onChange={(next) => updateDraft(entry.key, { answerExplanation: next })}
                        isAr={isAr}
                        uploadScope={uploadScope}
                      />
                    </div>
                  ))}

                  <div className="flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addAnotherDraft}
                      className="rounded-xl border-primary text-primary gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      {isAr ? "إضافة سؤال آخر" : "Add another question"}
                    </Button>
                  </div>
                </>
              )}

              <CourseLessonAssignFields
                isAr={isAr}
                value={assignment}
                onChange={setAssignment}
                variant={assignVariant}
                className="pt-2 border-t border-[#E2E8F0]"
              />
            </div>
            <div className="flex gap-3 mt-6 justify-end flex-wrap">
              <Button variant="outline" onClick={closeModal} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSave} disabled={saving} className="rounded-xl bg-primary">
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isEditing ? (
                  isAr ? (
                    "حفظ التعديلات"
                  ) : (
                    "Save changes"
                  )
                ) : isAr ? (
                  "إضافة"
                ) : (
                  "Add"
                )}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isAr ? "حذف السؤال؟" : "Delete question?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isAr
                ? "هل أنت متأكد من حذف هذا السؤال؟ لا يمكن التراجع عن هذا الإجراء."
                : "Are you sure you want to delete this question? This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">{isAr ? "إلغاء" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!!deletingId}
              className="rounded-xl bg-red-600 hover:bg-red-700"
            >
              {deletingId ? (isAr ? "جاري الحذف…" : "Deleting…") : isAr ? "حذف" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <QuestionBulkImportModal
        open={showBulkImport}
        onClose={() => setShowBulkImport(false)}
        isAr={isAr}
        defaultCategory={
          !freeFolders && selectedFolder && selectedFolder !== UNCATEGORIZED_FOLDER ? selectedFolder : undefined
        }
        uploadScope={uploadScope}
        onComplete={() => {
          refetch()
          if (freeFolders) refetchFolders()
        }}
      />
    </div>
  )
}
