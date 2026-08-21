"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { m } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  FileText,
  Folder,
  GripVertical,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Sparkles,
  PenLine,
  FolderPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApi, api } from "@/hooks/use-api";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider";
import { isPastTestsTenant, isPastTestsTenantHost } from "@/lib/mathapex";
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils";
import { QuestionBankNestedFolderPicker } from "@/components/admin/question-bank-nested-folder-picker";
import { QuestionBankFolderTileGrid } from "@/components/admin/question-bank-folder-tile-grid";
import {
  MathapexManualQuestionFields,
  emptyManualQuestion,
  serializeManualQuestion,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields";
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields";
import type { PlatformUploadScope } from "@/lib/upload-platform-file";
import {
  QUESTION_BANK_DIFFICULTIES,
  QUESTION_BANK_UNCATEGORIZED,
  serializeAnswerExplanation,
  type AnswerExplanation,
} from "@/lib/answer-explanation";
import {
  buildChildFolderEntries,
  buildFolderPathMap,
  countItemsForFolder,
  flattenFolderPathOptions,
  isUncategorizedFolderCategory,
  itemMatchesFolderCategory,
  type QuestionBankFolderRow,
} from "@/lib/question-bank-folders";

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};
const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const TEST_DRAG_MIME = "application/x-mathapex-test-ids";

type TestRow = {
  id: string;
  title: string;
  titleAr?: string | null;
  coverUrl?: string | null;
  pdfUrl?: string | null;
  examMonth: number;
  examYear: number;
  region?: string | null;
  duration?: number;
  passingScore?: number;
  maxAttempts?: number;
  retakeUntilPass?: boolean;
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  status: string;
  category?: string | null;
  questions?: number;
  module1?: { id: string; questionsCount?: number; title?: string } | null;
  module2?: { id: string; questionsCount?: number; title?: string } | null;
};

type TestForm = {
  title: string;
  titleAr: string;
  coverUrl: string;
  pdfUrl: string;
  examMonth: number;
  examYear: number;
  region: string;
  duration: number;
  passingScore: number;
  maxAttempts: number;
  retakeUntilPass: boolean;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  status: "active" | "inactive";
  category: string;
};

const emptyForm = (): TestForm => ({
  title: "",
  titleAr: "",
  coverUrl: "",
  pdfUrl: "",
  examMonth: new Date().getMonth() + 1,
  examYear: new Date().getFullYear(),
  region: "International",
  duration: 60,
  passingScore: 70,
  maxAttempts: 1,
  retakeUntilPass: false,
  randomizeQuestions: false,
  randomizeOptions: false,
  status: "active",
  category: "",
});

const REGION_OPTIONS = [
  "International",
  "US",
  "Form A",
  "Form B",
  "School Day",
];

type BankItem = {
  id: string;
  question: string;
  questionAr?: string | null;
  category?: string | null;
  folderId?: string | null;
  order?: number | null;
};

async function uploadAsset(file: File, mode: "admin" | "instructor"): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  const res =
    mode === "admin"
      ? await api.uploadAdminFile(fd)
      : await api.uploadInstructorFile(fd);
  return (res as { data?: { url?: string } })?.data?.url ?? null;
}

function coverSrc(url?: string | null) {
  if (!url) return "";
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url;
}

type MathapexTestsPageContentProps = {
  mode: "admin" | "instructor";
  testsBasePath: string;
  questionBankPath: string;
  dashboardFallback: string;
};

export function MathapexTestsPageContent({
  mode,
  testsBasePath,
  questionBankPath,
  dashboardFallback,
}: MathapexTestsPageContentProps) {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const basePath = pathname.split("?")[0];
  const folderParam = searchParams.get("folder");
  const selectedFolder = useMemo(() => {
    if (!folderParam) return null;
    return folderParam === "uncategorized" ? QUESTION_BANK_UNCATEGORIZED : folderParam;
  }, [folderParam]);
  const themeCtx = useThemeConfigOptional();
  const { showToast } = useStore();
  const [pastTestsHost, setPastTestsHost] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TestForm>(emptyForm());
  const [selectedBankIds, setSelectedBankIds] = useState<Set<string>>(
    new Set(),
  );
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [questionSource, setQuestionSource] = useState<"bank" | "manual">("bank");
  const [manualQuestion, setManualQuestion] = useState<ManualQuestionDraft>(emptyManualQuestion());
  const [manualDifficulty, setManualDifficulty] = useState("medium");
  const [manualAnswerExplanation, setManualAnswerExplanation] = useState<AnswerExplanation | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const moveInFlight = useRef(false);
  const [dragTestIds, setDragTestIds] = useState<string[] | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);

  const pastTestsTenant =
    pastTestsHost ||
    isPastTestsTenant(
      themeCtx?.config?.tenantRequestHost,
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    );

  useEffect(() => {
    if (typeof window !== "undefined")
      setPastTestsHost(isPastTestsTenantHost(window.location.hostname));
  }, []);

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return;
    if (!pastTestsTenant) router.replace(dashboardFallback);
  }, [themeCtx, themeCtx?.loading, pastTestsTenant, router, dashboardFallback]);

  const {
    data: res,
    loading,
    refetch,
  } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminTests({ limit: 200 })
        : api.getInstructorTests({ limit: 200 }),
    { immediate: pastTestsTenant },
  );

  const { data: foldersRes, refetch: refetchFolders } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminQuestionBankFolders()
        : api.getInstructorQuestionBankFolders(),
    { immediate: pastTestsTenant },
  );

  const { data: bankRes } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminQuestionBank()
        : api.getInstructorQuestionBank(),
    { immediate: pastTestsTenant && modalOpen },
  );

  const rows = useMemo<TestRow[]>(() => {
    const raw = res as { data?: TestRow[] } | TestRow[] | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return (Array.isArray(list) ? list : []).map((r) => ({
      id: String(r.id),
      title: String(r.title || ""),
      titleAr: r.titleAr,
      coverUrl: r.coverUrl,
      pdfUrl: r.pdfUrl,
      examMonth: Number(r.examMonth) || 1,
      examYear: Number(r.examYear) || new Date().getFullYear(),
      region: r.region ?? null,
      duration: Number(r.duration) || 60,
      passingScore: r.passingScore,
      maxAttempts: r.maxAttempts,
      retakeUntilPass: r.retakeUntilPass,
      status: String(r.status || "active"),
      category: r.category ?? null,
      questions: Number(r.questions) || 0,
      module1: r.module1 ?? null,
      module2: r.module2 ?? null,
    }));
  }, [res]);

  const folders = useMemo<QuestionBankFolderRow[]>(() => {
    const raw = foldersRes as { data?: QuestionBankFolderRow[] } | QuestionBankFolderRow[] | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return Array.isArray(list) ? list : [];
  }, [foldersRes]);

  const folderPathMap = useMemo(() => buildFolderPathMap(folders), [folders]);
  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  const uncategorizedCount = useMemo(
    () =>
      rows.filter((r) => isUncategorizedFolderCategory(r.category, folderPathMap, folders)).length,
    [rows, folderPathMap, folders],
  );

  const freeFolderEntries = useMemo(() => {
    const parentId =
      selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED ? selectedFolder : null;
    return buildChildFolderEntries(
      folders,
      parentId,
      (folderId) => countItemsForFolder(folderId, rows, folderPathMap, folders),
      uncategorizedCount,
      isAr ? "غير مصنف" : "Uncategorized",
    );
  }, [folders, selectedFolder, rows, folderPathMap, uncategorizedCount, isAr]);

  const activeFolderTests = useMemo(() => {
    if (!selectedFolder) return [];
    if (selectedFolder === QUESTION_BANK_UNCATEGORIZED) {
      return rows.filter((r) =>
        isUncategorizedFolderCategory(r.category, folderPathMap, folders),
      );
    }
    return rows.filter((r) =>
      itemMatchesFolderCategory(r.category, selectedFolder, folderPathMap, folders),
    );
  }, [selectedFolder, rows, folderPathMap, folders]);

  const currentFolderMeta =
    selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED
      ? folderById.get(selectedFolder)
      : null;

  const selectedFolderPath =
    selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED
      ? folderPathMap.get(selectedFolder) ?? ""
      : "";

  const folderPathOptions = useMemo(
    () => flattenFolderPathOptions(folders, folderPathMap),
    [folders, folderPathMap],
  );

  const folderLabel =
    selectedFolder === QUESTION_BANK_UNCATEGORIZED
      ? isAr
        ? "غير مصنف"
        : "Uncategorized"
      : currentFolderMeta?.name || selectedFolder || "";

  const openFolder = (folderKey: string) => {
    const param = folderKey === QUESTION_BANK_UNCATEGORIZED ? "uncategorized" : folderKey;
    router.push(`${basePath}?folder=${encodeURIComponent(param)}`, { scroll: false });
  };

  const closeFolder = () => {
    router.replace(basePath, { scroll: false });
  };

  const categoryLocked =
    !editingId &&
    !!selectedFolder &&
    selectedFolder !== QUESTION_BANK_UNCATEGORIZED &&
    modalOpen;

  const categoryRequired = !editingId && !categoryLocked && modalOpen;

  const bankItems = useMemo<BankItem[]>(() => {
    const raw = bankRes as { data?: BankItem[] } | BankItem[] | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return Array.isArray(list) ? list : [];
  }, [bankRes]);

  const bankFolders = useMemo(() => {
    const raw = foldersRes as { data?: Array<{ id: string; name: string; parentId?: string | null; order?: number | null; _count?: { items?: number } }> } | Array<{ id: string; name: string; parentId?: string | null; order?: number | null; _count?: { items?: number } }> | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return Array.isArray(list) ? list : [];
  }, [foldersRes]);

  const monthLabel = (m: number, y: number) => {
    const name = isAr ? MONTHS_AR[m - 1] : MONTHS_EN[m - 1];
    return `${name} ${y}`;
  };

  const uploadScope: PlatformUploadScope = mode === "admin" ? "admin" : "instructor";

  const resetManualQuestionState = () => {
    setQuestionSource("bank");
    setManualQuestion(emptyManualQuestion());
    setManualDifficulty("medium");
    setManualAnswerExplanation(null);
  };

  const openCreate = (prefillFolderId?: string) => {
    setEditingId(null);
    const next = emptyForm();
    if (prefillFolderId && prefillFolderId !== QUESTION_BANK_UNCATEGORIZED) {
      next.category = folderPathMap.get(prefillFolderId) ?? "";
    }
    setForm(next);
    setSelectedBankIds(new Set());
    resetManualQuestionState();
    setModalOpen(true);
  };

  const openEdit = (row: TestRow) => {
    setEditingId(row.id);
    setForm({
      title: row.title,
      titleAr: row.titleAr || "",
      coverUrl: row.coverUrl || "",
      pdfUrl: row.pdfUrl || "",
      examMonth: row.examMonth,
      examYear: row.examYear,
      region: row.region || "International",
      duration: row.duration ?? 60,
      passingScore: row.passingScore ?? 70,
      maxAttempts: row.maxAttempts ?? 1,
      retakeUntilPass: Boolean(row.retakeUntilPass),
      randomizeQuestions: Boolean(row.randomizeQuestions),
      randomizeOptions: Boolean(row.randomizeOptions),
      status: row.status === "inactive" ? "inactive" : "active",
      category: row.category || "",
    });
    setSelectedBankIds(new Set());
    resetManualQuestionState();
    setModalOpen(true);
  };

  const toggleBank = (id: string) => {
    setSelectedBankIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulkSelectBank = (ids: string[], selected: boolean) => {
    setSelectedBankIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (selected) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      showToast(isAr ? "العنوان مطلوب" : "Title is required", "error");
      return;
    }

    const resolvedCategory = categoryLocked ? selectedFolderPath : form.category.trim();
    if (categoryRequired && !resolvedCategory) {
      showToast(isAr ? "اختر التصنيف (المجلد)" : "Select a category (folder)", "error");
      return;
    }

    const manualPayload =
      !editingId && questionSource === "manual"
        ? serializeManualQuestion(manualQuestion)
        : null;

    const hasContent =
      !!form.pdfUrl.trim() ||
      selectedBankIds.size > 0 ||
      !!manualPayload;

    if (!editingId && !hasContent) {
      showToast(
        isAr
          ? questionSource === "manual"
            ? "أكمل السؤال اليدوي أو اختر أسئلة من البنك"
            : "اختر أسئلة من البنك أو ارفع PDF"
          : questionSource === "manual"
            ? "Complete the manual question or pick from bank"
            : "Select bank questions or upload PDF",
        "error",
      );
      return;
    }

    if (!editingId && questionSource === "manual" && !manualPayload) {
      showToast(
        isAr
          ? "أكمل السؤال وحدد الإجابة الصحيحة"
          : "Complete question and mark correct answer",
        "error",
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        titleAr: form.titleAr.trim() || null,
        coverUrl: form.coverUrl.trim() || null,
        pdfUrl: form.pdfUrl.trim() || null,
        examMonth: form.examMonth,
        examYear: form.examYear,
        region: form.region.trim() || null,
        createModules: true,
        duration: form.duration,
        passingScore: Math.min(100, Math.max(0, Number(form.passingScore) || 70)),
        maxAttempts: form.retakeUntilPass ? 0 : Math.max(0, Math.floor(Number(form.maxAttempts) || 0)),
        retakeUntilPass: form.retakeUntilPass,
        randomizeQuestions: form.randomizeQuestions,
        randomizeOptions: form.randomizeOptions,
        status: form.status,
        category: resolvedCategory || null,
        ...(selectedBankIds.size > 0 && questionSource === "bank"
          ? { questionBankItemIds: [...selectedBankIds] }
          : {}),
      };
      const response = editingId
        ? mode === "admin"
          ? await api.updateAdminTest(editingId, payload)
          : await api.updateInstructorTest(editingId, payload)
        : mode === "admin"
          ? await api.createAdminTest(payload)
          : await api.createInstructorTest(payload);
      if (!response?.success) {
        showToast(isAr ? "تعذر الحفظ" : "Failed to save", "error");
        return;
      }

      if (!editingId && manualPayload) {
        const created = response as {
          data?: { id?: string; module1?: { id?: string } | null };
        };
        const newTestId = created?.data?.module1?.id || created?.data?.id;
        if (!newTestId) {
          showToast(isAr ? "تم إنشاء الاختبار لكن فشل إضافة السؤال" : "Test created but question failed", "error");
          setModalOpen(false);
          refetch();
          return;
        }
        const questionBody = {
          ...manualPayload,
          category: resolvedCategory || null,
          difficulty: manualDifficulty,
          answerExplanation: serializeAnswerExplanation(manualAnswerExplanation),
        };
        const qRes =
          mode === "admin"
            ? await api.addAdminTestQuestion(newTestId, questionBody)
            : await api.addInstructorTestQuestion(newTestId, questionBody);
        if (!qRes?.success) {
          showToast(isAr ? "تم إنشاء الاختبار لكن فشل إضافة السؤال" : "Test created but question failed", "error");
          setModalOpen(false);
          refetch();
          return;
        }
      }
      showToast(isAr ? "تم الحفظ" : "Saved", "success");
      setModalOpen(false);
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeletingId(id);
    try {
      const response =
        mode === "admin"
          ? await api.deleteAdminTest(id)
          : await api.deleteInstructorTest(id);
      if (!response?.success) {
        showToast(isAr ? "تعذر الحذف" : "Failed to delete", "error");
        return;
      }
      showToast(isAr ? "تم الحذف" : "Deleted", "success");
      setDeleteTargetId(null);
      refetch();
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const response =
        mode === "admin"
          ? await api.seedAdminDemoTests()
          : await api.seedInstructorDemoTests();
      const data = (response as { data?: { seeded?: number; total?: number } })
        ?.data;
      showToast(
        isAr
          ? `تم إضافة ${data?.seeded ?? 0} اختبار (المجموع: ${data?.total ?? 0})`
          : `Added ${data?.seeded ?? 0} tests (total: ${data?.total ?? 0})`,
        "success",
      );
      refetch();
    } catch {
      showToast(isAr ? "فشل إضافة البيانات" : "Failed to seed data", "error");
    } finally {
      setSeeding(false);
    }
  };

  const handleMoveTests = async (testIds: string[], targetFolderId: string) => {
    if (testIds.length === 0 || moveInFlight.current) {
      return { success: false, message: isAr ? "لا توجد اختبارات" : "No tests selected" };
    }

    if (targetFolderId === selectedFolder) {
      return {
        success: false,
        message: isAr ? "الاختبار موجود بالفعل في هذا المجلد" : "Test is already in this folder",
      };
    }

    const category =
      targetFolderId === QUESTION_BANK_UNCATEGORIZED
        ? null
        : folderPathMap.get(targetFolderId) ?? folderById.get(targetFolderId)?.name ?? "";

    if (targetFolderId !== QUESTION_BANK_UNCATEGORIZED && !category) {
      return {
        success: false,
        message: isAr ? "تعذر تحديد المجلد" : "Could not resolve folder",
      };
    }

    moveInFlight.current = true;
    try {
      const results = await Promise.all(
        testIds.map((id) =>
          mode === "admin"
            ? api.updateAdminTest(id, { category })
            : api.updateInstructorTest(id, { category }),
        ),
      );
      const failed = results.filter((r) => !r?.success);
      if (failed.length > 0) {
        return {
          success: false,
          message: isAr ? "فشل نقل بعض الاختبارات" : "Failed to move some tests",
        };
      }
      showToast(
        isAr
          ? `تم نقل ${testIds.length} اختبار`
          : `Moved ${testIds.length} test${testIds.length === 1 ? "" : "s"}`,
        "success",
      );
      setDragTestIds(null);
      await refetch();
      return { success: true };
    } catch {
      return { success: false, message: isAr ? "فشل النقل" : "Move failed" };
    } finally {
      moveInFlight.current = false;
    }
  };

  const onTestDragStart = (e: React.DragEvent, testId: string) => {
    if (!selectedFolder || freeFolderEntries.length === 0) {
      e.preventDefault();
      return;
    }
    const ids = [testId];
    setDragTestIds(ids);
    e.dataTransfer.setData(TEST_DRAG_MIME, JSON.stringify(ids));
    e.dataTransfer.setData("text/plain", JSON.stringify(ids));
    e.dataTransfer.effectAllowed = "move";
  };

  const onTestDragEnd = () => {
    setDragTestIds(null);
  };

  const canDragTests = Boolean(selectedFolder && freeFolderEntries.length > 0);

  const handleAddFolder = async () => {
    const name = window.prompt(isAr ? "اسم المجلد الجديد" : "New folder name")?.trim();
    if (!name) return;
    const parentId =
      selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED ? selectedFolder : null;
    setCreatingFolder(true);
    try {
      const res =
        mode === "admin"
          ? await api.createAdminQuestionBankFolder({ name, parentId })
          : await api.createInstructorQuestionBankFolder({ name, parentId });
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل إنشاء المجلد" : "Failed to create folder"), "error");
        return;
      }
      showToast(isAr ? "تم إنشاء المجلد" : "Folder created", "success");
      await refetchFolders();
      const created = (res as { data?: { id?: string } }).data;
      if (created?.id) openFolder(created.id);
    } catch {
      showToast(isAr ? "فشل إنشاء المجلد" : "Failed to create folder", "error");
    } finally {
      setCreatingFolder(false);
    }
  };

  if (!themeCtx || themeCtx.loading || !pastTestsTenant) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    );
  }

  return (
    <m.div {...fadeUp} className="space-y-6" dir={dir}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {selectedFolder ? (
            <button
              type="button"
              onClick={closeFolder}
              className="mb-2 flex items-center gap-1 text-sm font-medium text-[#64748B] hover:text-primary"
            >
              <ChevronLeft className="h-4 w-4" />
              {isAr ? "العودة للمجلدات" : "Back to folders"}
            </button>
          ) : null}
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {selectedFolder
              ? `${isAr ? "إدارة التجارب السابقة" : "Past Trials"} / ${folderLabel}`
              : isAr
                ? "إدارة التجارب السابقة"
                : "Past Trials"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {selectedFolder
              ? isAr
                ? `تجارب تصنيف ${folderLabel}`
                : `Past Trials in ${folderLabel}`
              : isAr
                ? "امتحانات سابقة بوحدة Module 1 و Module 2 — والنتيجة النهائية تجمع الاثنين"
                : "Past exams with Module 1 & Module 2 — combined final score"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!selectedFolder ? (
            <Button
              variant="outline"
              onClick={handleSeedDemo}
              disabled={seeding}
              className="gap-2 rounded-xl"
            >
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isAr ? "بيانات تجريبية" : "Demo Data"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="gap-2 rounded-xl"
            disabled={creatingFolder}
            onClick={handleAddFolder}
          >
            {creatingFolder ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FolderPlus className="h-4 w-4" />
            )}
            {isAr ? "إضافة مجلد" : "Add folder"}
          </Button>
          <Button
            onClick={() =>
              openCreate(
                selectedFolder && selectedFolder !== QUESTION_BANK_UNCATEGORIZED
                  ? selectedFolder
                  : undefined,
              )
            }
            className="gap-2 rounded-xl"
          >
            <Plus className="h-4 w-4" />
            {isAr ? "إضافة اختبار" : "Add Test"}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
          </div>
        ) : !selectedFolder ? (
          <div className="p-5">
            <QuestionBankFolderTileGrid
              entries={freeFolderEntries}
              folders={folders}
              selectedFolder={selectedFolder}
              currentFolderMeta={currentFolderMeta}
              isAr={isAr}
              canDragFolders
              updateFolder={(id, data) =>
                mode === "admin"
                  ? api.updateAdminQuestionBankFolder(id, data)
                  : api.updateInstructorQuestionBankFolder(id, data)
              }
              onFolderOpen={openFolder}
              onFolderMoved={() => {
                showToast(isAr ? "تم نقل المجلد" : "Folder moved", "success");
                void refetchFolders();
              }}
              onMoveError={(message) => showToast(message, "error")}
              onCreateFolder={handleAddFolder}
              creatingFolder={creatingFolder}
              emptyHint={
                isAr
                  ? "لا توجد مجلدات بعد — أنشئ مجلدًا للبدء"
                  : "No folders yet — create one to get started"
              }
              countLabel={(count) =>
                count === 0
                  ? isAr
                    ? "لا توجد اختبارات بعد"
                    : "No tests yet"
                  : isAr
                    ? `${count} اختبار`
                    : `${count} test${count === 1 ? "" : "s"}`
              }
            />
          </div>
        ) : (
          <>
            {freeFolderEntries.length > 0 ? (
              <div className="p-5 border-b border-[#E2E8F0]">
                <QuestionBankFolderTileGrid
                  entries={freeFolderEntries}
                  folders={folders}
                  selectedFolder={selectedFolder}
                  currentFolderMeta={currentFolderMeta}
                  isAr={isAr}
                  canDragFolders
                  updateFolder={(id, data) =>
                    mode === "admin"
                      ? api.updateAdminQuestionBankFolder(id, data)
                      : api.updateInstructorQuestionBankFolder(id, data)
                  }
                  moveItemsToFolder={(targetFolderId, itemIds) =>
                    handleMoveTests(itemIds, targetFolderId)
                  }
                  itemDragMimeType={TEST_DRAG_MIME}
                  dragItemIds={dragTestIds}
                  onFolderOpen={openFolder}
                  onFolderMoved={() => {
                    showToast(isAr ? "تم نقل المجلد" : "Folder moved", "success");
                    void refetchFolders();
                  }}
                  onItemsMoved={() => setDragTestIds(null)}
                  onMoveError={(message) => showToast(message, "error")}
                  onCreateFolder={handleAddFolder}
                  creatingFolder={creatingFolder}
                  itemsDropHint={
                    activeFolderTests.length > 0
                      ? isAr
                        ? "اسحب الاختبار من القائمة وأفلته على أحد المجلدات لنقله."
                        : "Drag a test from the list and drop it onto a folder to move it."
                      : undefined
                  }
                  countLabel={(count) =>
                    count === 0
                      ? isAr
                        ? "لا توجد اختبارات بعد"
                        : "No tests yet"
                      : isAr
                        ? `${count} اختبار`
                        : `${count} test${count === 1 ? "" : "s"}`
                  }
                />
              </div>
            ) : null}
            {activeFolderTests.length === 0 && freeFolderEntries.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <Folder className="mx-auto mb-3 h-10 w-10 text-[#CBD5E1]" />
                <p className="text-sm text-[#64748B]">
                  {isAr ? `لا توجد اختبارات في ${folderLabel}` : `No tests in ${folderLabel}`}
                </p>
                <Button
                  onClick={() => openCreate(selectedFolder)}
                  className="mt-4 gap-2 rounded-xl"
                >
                  <Plus className="h-4 w-4" /> {isAr ? "إضافة اختبار" : "Add Test"}
                </Button>
              </div>
            ) : activeFolderTests.length > 0 ? (
              <div className="divide-y divide-[#E2E8F0]">
                {activeFolderTests.map((row) => (
                  <div
                    key={row.id}
                    draggable={canDragTests}
                    onDragStart={(e) => onTestDragStart(e, row.id)}
                    onDragEnd={onTestDragEnd}
                    className={`flex flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-[#F8FAFC] ${
                      dragTestIds?.includes(row.id) ? "opacity-60 bg-primary/5" : ""
                    } ${canDragTests ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      {canDragTests ? (
                        <GripVertical
                          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                          aria-hidden
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {isAr ? row.titleAr || row.title : row.title}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-[#64748B]">
                          <span>{monthLabel(row.examMonth, row.examYear)}</span>
                          {row.region ? (
                            <>
                              <span>•</span>
                              <span>{row.region}</span>
                            </>
                          ) : null}
                          <span>•</span>
                          <span>
                            M1: {row.module1?.questionsCount ?? 0} · M2:{" "}
                            {row.module2?.questionsCount ?? 0}{" "}
                            {isAr ? "سؤال" : "q"}
                          </span>
                          <span>•</span>
                          <span className="capitalize">{row.status}</span>
                        </div>
                      </div>
                    </div>
                    <div
                      className="flex gap-2"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                    >
                      {row.module1?.id ? (
                        <Link
                          href={`${testsBasePath}/${row.module1.id}/questions`}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium hover:bg-violet-50 text-violet-700"
                          title={isAr ? "أسئلة الوحدة 1" : "Module 1 questions"}
                        >
                          M1
                        </Link>
                      ) : null}
                      {row.module2?.id ? (
                        <Link
                          href={`${testsBasePath}/${row.module2.id}/questions`}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium hover:bg-sky-50 text-sky-700"
                          title={isAr ? "أسئلة الوحدة 2" : "Module 2 questions"}
                        >
                          M2
                        </Link>
                      ) : (
                        <Link
                          href={`${testsBasePath}/${row.id}/questions`}
                          className="rounded-lg p-2 hover:bg-violet-50 text-violet-700"
                          title={isAr ? "إدارة الأسئلة" : "Manage questions"}
                        >
                          <ListChecks className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="rounded-lg p-2 hover:bg-[#F1F5F9]"
                      >
                        <Pencil className="h-4 w-4 text-[#64748B]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDelete(row.id)}
                        disabled={deletingId === row.id}
                        className="rounded-lg p-2 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === row.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-red-500" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) resetManualQuestionState();
        }}
      >
        <DialogContent
          className={`max-h-[90vh] overflow-y-auto ${questionSource === "manual" && !editingId ? "max-w-3xl" : "max-w-2xl"}`}
        >
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? isAr
                  ? "تعديل تجربة سابقة"
                  : "Edit Past Trial"
                : isAr
                  ? "إضافة تجربة سابقة"
                  : "Add Past Trial"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "العنوان (EN)" : "Title (EN)"}
                </label>
                <Input
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "العنوان (AR)" : "Title (AR)"}
                </label>
                <Input
                  value={form.titleAr}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, titleAr: e.target.value }))
                  }
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                {isAr ? "التصنيف" : "Category"}
                {categoryLocked
                  ? isAr
                    ? " (المجلد الحالي)"
                    : " (current folder)"
                  : categoryRequired
                    ? isAr
                      ? " (مطلوب)"
                      : " (required)"
                    : isAr
                      ? " (اختياري)"
                      : " (optional)"}
              </label>
              <select
                value={categoryLocked ? selectedFolderPath : form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                disabled={categoryLocked}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
              >
                <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                {folderPathOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "الشهر" : "Month"}
                </label>
                <select
                  value={form.examMonth}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      examMonth: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {isAr ? MONTHS_AR[m - 1] : MONTHS_EN[m - 1]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "السنة" : "Year"}
                </label>
                <Input
                  type="number"
                  min={2000}
                  max={2100}
                  value={form.examYear}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, examYear: Number(e.target.value) }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {isAr ? "النوع / المنطقة" : "Exam type / Region"}
              </label>
              <select
                value={
                  REGION_OPTIONS.includes(form.region)
                    ? form.region
                    : form.region
                      ? "__custom__"
                      : "International"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "__custom__") {
                    setForm((f) => ({
                      ...f,
                      region: f.region && !REGION_OPTIONS.includes(f.region) ? f.region : "",
                    }));
                  } else {
                    setForm((f) => ({ ...f, region: v }));
                  }
                }}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="__custom__">{isAr ? "مخصص…" : "Custom…"}</option>
              </select>
              {!REGION_OPTIONS.includes(form.region) ? (
                <Input
                  className="mt-2"
                  placeholder={isAr ? "اكتب النوع أو المنطقة" : "Enter type / region"}
                  value={form.region}
                  onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
                />
              ) : null}
              <p className="mt-1 text-xs text-[#64748B]">
                {isAr
                  ? "مثال: International — يظهر على بطاقة التجربة للطالب"
                  : "e.g. International — shown on the student Past Trial card"}
              </p>
            </div>

            {editingId ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
                <p className="mb-2 font-medium text-[#0F172A]">
                  {isAr ? "الوحدات (Module 1 / Module 2)" : "Modules (Module 1 / Module 2)"}
                </p>
                <p className="mb-3 text-xs text-[#64748B]">
                  {isAr
                    ? "أضف أسئلة كل وحدة من الروابط أدناه. الدرجة النهائية للطالب تجمع نتيجتي الوحدتين."
                    : "Add questions per module below. The student final score aggregates both modules."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const row = rows.find((r) => r.id === editingId);
                    const m1 = row?.module1?.id;
                    const m2 = row?.module2?.id;
                    return (
                      <>
                        <Link
                          href={
                            m1
                              ? `${testsBasePath}/${m1}/questions`
                              : `${testsBasePath}/${editingId}/questions`
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-700"
                        >
                          <ListChecks className="h-3.5 w-3.5" />
                          {isAr ? "أسئلة الوحدة 1" : "Module 1 questions"}
                          {row?.module1?.questionsCount != null
                            ? ` (${row.module1.questionsCount})`
                            : ""}
                        </Link>
                        <Link
                          href={
                            m2
                              ? `${testsBasePath}/${m2}/questions`
                              : `${testsBasePath}/${editingId}/questions`
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
                        >
                          <ListChecks className="h-3.5 w-3.5" />
                          {isAr ? "أسئلة الوحدة 2" : "Module 2 questions"}
                          {row?.module2?.questionsCount != null
                            ? ` (${row.module2.questionsCount})`
                            : ""}
                        </Link>
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B]">
                {isAr
                  ? "عند الحفظ يُنشأ تلقائيًا Module 1 و Module 2 تحت هذه التجربة. الأسئلة الأولية تذهب للوحدة 1."
                  : "On save, Module 1 and Module 2 are created under this Past Trial. Initial questions go to Module 1."}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">
                {isAr ? "مدة الاختبار (بالدقائق)" : "Test duration (minutes)"}
              </label>
              <Input
                type="number"
                min={1}
                max={600}
                value={form.duration}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    duration: Number(e.target.value) || 60,
                  }))
                }
              />
              <p className="mt-1 text-xs text-[#64748B]">
                {isAr
                  ? "الوقت المحدد للاختبار التفاعلي"
                  : "Time limit for the interactive test"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "درجة النجاح (%)" : "Passing score (%)"}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.passingScore}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      passingScore: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {isAr ? "عدد المحاولات" : "Max attempts"}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.maxAttempts}
                  disabled={form.retakeUntilPass}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      maxAttempts: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
                <p className="mt-1 text-xs text-[#64748B]">
                  {form.retakeUntilPass
                    ? isAr
                      ? "مُعطّل أثناء «إعادة حتى النجاح»"
                      : "Disabled while “retake until pass” is on"
                    : isAr
                      ? "0 = غير محدود"
                      : "0 = unlimited"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  {isAr ? "إعادة حتى النجاح" : "Retake until pass"}
                </p>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "يسمح للطالب بإعادة الاختبار حتى يصل لنسبة النجاح ثم يُقفل"
                    : "Allow student to retake until passing score, then lock"}
                </p>
              </div>
              <Switch
                checked={form.retakeUntilPass}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, retakeUntilPass: v }))
                }
                className="data-[state=checked]:bg-medex-red"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">
                    {isAr ? "ترتيب عشوائي للأسئلة" : "Randomize questions"}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isAr ? "كل طالب يرى ترتيباً مختلفاً" : "Each student sees a different order"}
                  </p>
                </div>
                <Switch
                  checked={form.randomizeQuestions}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, randomizeQuestions: v }))}
                  className="data-[state=checked]:bg-medex-red"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">
                    {isAr ? "ترتيب عشوائي للاختيارات" : "Randomize options"}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isAr ? "خلط ترتيب الإجابات لكل سؤال" : "Shuffle answer choices per question"}
                  </p>
                </div>
                <Switch
                  checked={form.randomizeOptions}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, randomizeOptions: v }))}
                  className="data-[state=checked]:bg-medex-red"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {isAr ? "PDF (اختياري)" : "PDF (optional)"}
              </label>
              <div className="flex gap-2">
                <Input
                  value={form.pdfUrl}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, pdfUrl: e.target.value }))
                  }
                  placeholder="URL"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploadingPdf}
                  onClick={() => pdfInputRef.current?.click()}
                >
                  {uploadingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                </Button>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingPdf(true);
                    try {
                      const url = await uploadAsset(file, mode);
                      if (url) setForm((f) => ({ ...f, pdfUrl: url }));
                    } finally {
                      setUploadingPdf(false);
                    }
                  }}
                />
              </div>
            </div>

            {!editingId && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setQuestionSource("bank")}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      questionSource === "bank"
                        ? "border-violet-500 bg-violet-50 text-violet-700"
                        : "border-[#E2E8F0] text-[#64748B] hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {isAr ? "من بنك الأسئلة" : "From question bank"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionSource("manual")}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      questionSource === "manual"
                        ? "border-violet-500 bg-violet-50 text-violet-700"
                        : "border-[#E2E8F0] text-[#64748B] hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    {isAr ? "إضافة يدوياً" : "Add manually"}
                  </button>
                </div>

                {questionSource === "bank" ? (
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-violet-600" />
                      <label className="text-sm font-medium">
                        {isAr
                          ? "اختر من بنك الأسئلة"
                          : "Pick from Question Bank"}
                      </label>
                    </div>
                    <QuestionBankNestedFolderPicker
                      folders={bankFolders}
                      items={bankItems}
                      selectedIds={selectedBankIds}
                      onToggle={toggleBank}
                      onBulkSelect={bulkSelectBank}
                      isAr={isAr}
                      maxHeight="max-h-56"
                    />
                  </div>
                ) : (
                  <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {isAr ? "إضافة سؤال يدوياً" : "Add question manually"}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {isAr
                          ? "نفس نموذج إضافة سؤال في بنك الأسئلة"
                          : "Same form as the question bank"}
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        {isAr ? "المستوى" : "Difficulty"}
                      </label>
                      <div className="flex gap-2">
                        {QUESTION_BANK_DIFFICULTIES.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setManualDifficulty(d)}
                            className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                              manualDifficulty === d
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-[#E2E8F0] bg-white"
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <MathapexManualQuestionFields
                      value={manualQuestion}
                      onChange={setManualQuestion}
                      isAr={isAr}
                      uploadScope={uploadScope}
                    />

                    <AnswerExplanationFields
                      value={manualAnswerExplanation}
                      onChange={setManualAnswerExplanation}
                      isAr={isAr}
                      uploadScope={uploadScope}
                    />
                  </div>
                )}
              </div>
            )}

            {editingId && (
              <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                {isAr
                  ? "لإضافة أسئلة يدوياً أو من البنك، استخدم زر إدارة الأسئلة في الجدول."
                  : "To add questions manually or from bank, use manage questions in the table."}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isAr ? (
                  "حفظ"
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isAr ? "حذف الاختبار؟" : "Delete test?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isAr
                ? "هل أنت متأكد من حذف هذا الاختبار؟ لا يمكن التراجع عن هذا الإجراء."
                : "Are you sure you want to delete this test? This action cannot be undone."}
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
    </m.div>
  );
}
