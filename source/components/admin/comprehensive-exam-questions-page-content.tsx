"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  Circle,
  CheckCircle,
  ImageIcon,
  ListChecks,
  Loader2,
  PenLine,
  Pencil,
  Plus,
  Trash2,
  X,
  FileDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApi, api } from "@/hooks/use-api";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils";
import type { PlatformUploadScope } from "@/lib/upload-platform-file";
import { QuestionBankNestedFolderPicker } from "@/components/admin/question-bank-nested-folder-picker";
import {
  BoundQuestionDragHandle,
  ReorderableQuestionItem,
  ReorderableQuestionList,
} from "@/components/admin/question-reorder";
import {
  MathapexManualQuestionFields,
  emptyManualQuestion,
  serializeManualQuestion,
  deserializeManualQuestion,
  createManualQuestionDraftEntry,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields";
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields";
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_DIFFICULTIES,
  serializeAnswerExplanation,
  parseAnswerExplanation,
  type AnswerExplanation,
} from "@/lib/answer-explanation";
import {
  downloadQuestionsCsv,
  questionBankItemToExportRow,
} from "@/lib/mathapex-export-questions";
import { QuestionExcelImportButton } from "@/components/admin/question-excel-import-button";
import type { ParsedImportQuestion } from "@/lib/mathapex-import-questions";

type BankItem = {
  id: string;
  question: string;
  questionAr?: string | null;
  category?: string | null;
  folderId?: string | null;
  options?: string | null;
  correctAnswer?: string | null;
  order?: number | null;
};

type ComprehensiveQuestion = {
  id: string;
  question: string;
  questionAr?: string | null;
  questionImageUrl?: string | null;
  type?: string | null;
  options?: string | null;
  correctAnswer?: string | null;
  category?: string | null;
  difficulty?: string | null;
  answerExplanation?: string | null;
  points?: number | null;
  order?: number | null;
};

type ComprehensiveExamQuestionsPageContentProps = {
  mode: "admin" | "instructor";
  examsBasePath: string;
  questionBankPath: string;
};

export function ComprehensiveExamQuestionsPageContent({
  mode,
  examsBasePath,
}: ComprehensiveExamQuestionsPageContentProps) {
  const params = useParams();
  const examId = params.id as string;
  const { locale } = useI18n();
  const isAr = locale === "ar";
  const { showToast } = useStore();
  const uploadScope: PlatformUploadScope = mode === "admin" ? "admin" : "instructor";

  const {
    data: examData,
    loading,
    refetch,
  } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminComprehensiveExam(examId)
        : api.getInstructorComprehensiveExamById(examId),
    { deps: [examId, mode] },
  );
  const { data: bankRes, refetch: refetchBank } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminQuestionBank()
        : api.getInstructorQuestionBank(),
    { deps: [mode] },
  );
  const { data: foldersRes } = useApi(
    () =>
      mode === "admin"
        ? api.getAdminQuestionBankFolders()
        : api.getInstructorQuestionBankFolders(),
    { deps: [mode] },
  );

  const [showBankModal, setShowBankModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [selectedBankIds, setSelectedBankIds] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [draftEntries, setDraftEntries] = useState<
    Array<{ key: string; form: ManualQuestionDraft; answerExplanation: AnswerExplanation | null }>
  >([{ ...createManualQuestionDraftEntry(), answerExplanation: null }]);
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [importingExcel, setImportingExcel] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<ComprehensiveQuestion | null>(null);
  const [editForm, setEditForm] = useState<ManualQuestionDraft>(emptyManualQuestion());
  const [editCategory, setEditCategory] = useState("");
  const [editDifficulty, setEditDifficulty] = useState("medium");
  const [editAnswerExplanation, setEditAnswerExplanation] = useState<AnswerExplanation | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [orderedQuestions, setOrderedQuestions] = useState<ComprehensiveQuestion[]>([]);
  const [bankItems, setBankItems] = useState<BankItem[]>([]);
  const reorderInFlight = useRef(false);
  const bankReorderInFlight = useRef(false);

  const exam =
    examData && typeof examData === "object" && "id" in examData
      ? (examData as {
          id: string;
          title: string;
          titleAr?: string | null;
          category?: string | null;
          questions?: ComprehensiveQuestion[];
        })
      : null;

  useEffect(() => {
    const list = exam?.questions ?? [];
    setOrderedQuestions(
      [...list].sort((a, b) => {
        const ao = typeof a.order === "number" ? a.order : 0;
        const bo = typeof b.order === "number" ? b.order : 0;
        return ao - bo;
      }),
    );
  }, [exam?.questions]);

  useEffect(() => {
    const raw = bankRes as { data?: BankItem[] } | BankItem[] | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    const items = Array.isArray(list) ? list : [];
    setBankItems(
      [...items].sort((a, b) => {
        const ac = a.category || "";
        const bc = b.category || "";
        if (ac !== bc) return ac.localeCompare(bc);
        const ao = typeof a.order === "number" ? a.order : 0;
        const bo = typeof b.order === "number" ? b.order : 0;
        return ao - bo;
      }),
    );
  }, [bankRes]);

  const bankFolders = useMemo(() => {
    const raw = foldersRes as { data?: unknown[] } | unknown[] | null;
    const list = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return Array.isArray(list) ? list : [];
  }, [foldersRes]);

  const questions = orderedQuestions;

  const closeManualModal = () => {
    setShowManualModal(false);
    setDraftEntries([{ ...createManualQuestionDraftEntry(), answerExplanation: null }]);
    setCategory("");
    setDifficulty("medium");
  };

  const openManualModal = () => {
    setCategory("");
    setDifficulty("medium");
    setDraftEntries([{ ...createManualQuestionDraftEntry(), answerExplanation: null }]);
    setShowManualModal(true);
  };

  const addAnotherDraft = () => {
    setDraftEntries((prev) => [...prev, { ...createManualQuestionDraftEntry(), answerExplanation: null }]);
  };

  const removeDraft = (key: string) => {
    setDraftEntries((prev) => (prev.length <= 1 ? prev : prev.filter((d) => d.key !== key)));
  };

  const updateDraft = (
    key: string,
    patch: Partial<{ form: ReturnType<typeof emptyManualQuestion>; answerExplanation: AnswerExplanation | null }>,
  ) => {
    setDraftEntries((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  };

  const parseOpts = (o: string | null | undefined) => {
    if (!o) return [];
    try {
      const arr = JSON.parse(o) as Array<{
        id?: string;
        text?: string;
        textAr?: string;
        isCorrect?: boolean;
      }>;
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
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

  const handleReorderQuestions = async (nextIds: string[]) => {
    const prev = orderedQuestions;
    const byId = new Map(prev.map((q) => [q.id, q]));
    const next = nextIds.map((id, index) => {
      const q = byId.get(id)!;
      return { ...q, order: index };
    });
    setOrderedQuestions(next);
    if (reorderInFlight.current) return;
    reorderInFlight.current = true;
    try {
      const res =
        mode === "admin"
          ? await api.reorderAdminComprehensiveQuestions(examId, nextIds)
          : await api.reorderInstructorComprehensiveExamQuestions(examId, nextIds);
      if (!res.success) {
        setOrderedQuestions(prev);
        showToast(res.message || (isAr ? "فشل إعادة الترتيب" : "Reorder failed"), "error");
      }
    } catch {
      setOrderedQuestions(prev);
      showToast(isAr ? "فشل إعادة الترتيب" : "Reorder failed", "error");
    } finally {
      reorderInFlight.current = false;
    }
  };

  const handleReorderBankFolder = async (folderId: string | null, nextIds: string[]) => {
    const prev = bankItems;
    setBankItems((items) => {
      const byId = new Map(items.map((q) => [q.id, q]));
      const reordered = nextIds.map((id, index) => ({ ...byId.get(id)!, order: index }));
      const others = items.filter((q) => !nextIds.includes(q.id));
      return [...others, ...reordered];
    });
    if (bankReorderInFlight.current) return;
    bankReorderInFlight.current = true;
    try {
      const res =
        mode === "admin"
          ? await api.reorderAdminQuestionBank(null, nextIds, folderId)
          : await api.reorderInstructorQuestionBank(null, nextIds, folderId);
      if (!res.success) {
        setBankItems(prev);
        showToast(res.message || (isAr ? "فشل إعادة الترتيب" : "Reorder failed"), "error");
        refetchBank();
      }
    } catch {
      setBankItems(prev);
      showToast(isAr ? "فشل إعادة الترتيب" : "Reorder failed", "error");
      refetchBank();
    } finally {
      bankReorderInFlight.current = false;
    }
  };

  const handleImport = async () => {
    if (selectedBankIds.size === 0) {
      showToast(
        isAr ? "اختر سؤالاً واحداً على الأقل" : "Select at least one question",
        "error",
      );
      return;
    }
    setImporting(true);
    try {
      const res = await (mode === "admin"
        ? api.importAdminComprehensiveExamQuestionsFromBank(examId, [...selectedBankIds])
        : api.importInstructorComprehensiveExamQuestionsFromBank(examId, [...selectedBankIds]));
      if (!res?.success) {
        throw new Error(
          res?.message || (isAr ? "فشل الاستيراد" : "Import failed"),
        );
      }
      showToast(isAr ? "تم استيراد الأسئلة" : "Questions imported", "success");
      setShowBankModal(false);
      setSelectedBankIds(new Set());
      refetch();
    } catch (err) {
      const msg = err instanceof Error ? err.message : isAr ? "فشل الاستيراد" : "Import failed";
      showToast(msg, "error");
    } finally {
      setImporting(false);
    }
  };

  const handleExcelImport = async (rows: ParsedImportQuestion[]) => {
    setImportingExcel(true);
    try {
      let saved = 0;
      for (const row of rows) {
        const body = {
          question: row.question,
          questionAr: row.questionAr,
          type: row.type,
          options: row.options,
          correctAnswer: row.correctAnswer,
          points: row.points,
          category: row.category || category || undefined,
          difficulty: row.difficulty || difficulty,
        };
        const res =
          mode === "admin"
            ? await api.addAdminComprehensiveQuestion(examId, body)
            : await api.addInstructorComprehensiveQuestion(examId, body);
        if (!res.success) {
          throw new Error(
            res.message || (isAr ? `فشل السطر ${row.rowNumber}` : `Row ${row.rowNumber} failed`),
          );
        }
        saved += 1;
      }
      showToast(
        isAr ? `تم استيراد ${saved} سؤال للامتحان الشامل` : `Imported ${saved} questions to exam`,
        "success",
      );
      refetch();
    } finally {
      setImportingExcel(false);
    }
  };

  const handleAddManual = async () => {
    if (!category) {
      showToast(isAr ? "اختر تصنيف السؤال (المجلد)" : "Select question category (folder)", "error");
      return;
    }
    const entriesToSave = draftEntries
      .map((entry) => ({ entry, payload: serializeManualQuestion(entry.form) }))
      .filter((item) => item.payload !== null);

    if (entriesToSave.length === 0) {
      showToast(
        isAr ? "أكمل السؤال وحدد الإجابة الصحيحة" : "Complete question and mark correct answer",
        "error",
      );
      return;
    }

    setSavingManual(true);
    try {
      let savedCount = 0;
      for (const { entry, payload } of entriesToSave) {
        const body = {
          ...payload!,
          category,
          difficulty,
          answerExplanation: serializeAnswerExplanation(entry.answerExplanation),
        };
        if (mode === "admin") {
          await api.addAdminComprehensiveQuestion(examId, body);
        } else {
          await api.addInstructorComprehensiveQuestion(examId, body);
        }
        savedCount += 1;
      }
      showToast(
        isAr
          ? savedCount === 1
            ? "تمت إضافة السؤال"
            : `تمت إضافة ${savedCount} أسئلة`
          : savedCount === 1
            ? "Question added"
            : `Added ${savedCount} questions`,
        "success",
      );
      closeManualModal();
      refetch();
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error");
    } finally {
      setSavingManual(false);
    }
  };

  const handleDelete = async (qId: string) => {
    setDeletingId(qId);
    try {
      await (mode === "admin"
        ? api.deleteAdminComprehensiveQuestion(examId, qId)
        : api.deleteInstructorComprehensiveQuestion(examId, qId));
      showToast(isAr ? "تم الحذف" : "Deleted", "success");
      refetch();
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const closeEditModal = () => {
    setEditingQuestion(null);
    setEditForm(emptyManualQuestion());
    setEditCategory("");
    setEditDifficulty("medium");
    setEditAnswerExplanation(null);
  };

  const openEditModal = (q: ComprehensiveQuestion) => {
    setEditingQuestion(q);
    setEditForm(
      deserializeManualQuestion({
        question: q.question,
        questionAr: q.questionAr ?? undefined,
        questionImageUrl: q.questionImageUrl,
        type: q.type ?? undefined,
        options: q.options ?? undefined,
      }),
    );
    setEditCategory(q.category || "");
    setEditDifficulty(q.difficulty || "medium");
    setEditAnswerExplanation(parseAnswerExplanation(q.answerExplanation));
  };

  const handleSaveEdit = async () => {
    if (!editingQuestion) return;
    if (!editCategory) {
      showToast(isAr ? "اختر تصنيف السؤال (المجلد)" : "Select question category (folder)", "error");
      return;
    }
    const payload = serializeManualQuestion(editForm);
    if (!payload) {
      showToast(
        isAr ? "أكمل السؤال وحدد الإجابة الصحيحة" : "Complete question and mark correct answer",
        "error",
      );
      return;
    }

    setSavingEdit(true);
    try {
      const body = {
        ...payload,
        category: editCategory,
        difficulty: editDifficulty,
        answerExplanation: serializeAnswerExplanation(editAnswerExplanation),
      };
      const res =
        mode === "admin"
          ? await api.updateAdminComprehensiveQuestion(examId, editingQuestion.id, body)
          : await api.updateInstructorComprehensiveQuestion(examId, editingQuestion.id, body);
      if (!res.success) {
        showToast(res.message || (isAr ? "فشل التحديث" : "Update failed"), "error");
        return;
      }
      showToast(isAr ? "تم تحديث السؤال" : "Question updated", "success");
      closeEditModal();
      refetch();
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading || !exam) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={examsBasePath}
        className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-primary"
      >
        <ChevronLeft className="h-4 w-4" /> {isAr ? "العودة" : "Back"}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {exam.titleAr || exam.title}
          </h1>
          <p className="text-sm text-[#64748B]">
            {questions.length} {isAr ? "أسئلة" : "questions"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {questions.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              onClick={() => {
                downloadQuestionsCsv(
                  `comprehensive-exam-${examId}-questions.csv`,
                  questions.map((q) =>
                    questionBankItemToExportRow({
                      question: q.question,
                      questionAr: q.questionAr ?? undefined,
                      type: q.type,
                      category: q.category ?? undefined,
                      difficulty: q.difficulty ?? undefined,
                      options: q.options ?? undefined,
                      correctAnswer: q.correctAnswer ?? undefined,
                      points: q.points,
                    }),
                  ),
                );
              }}
            >
              <FileDown className="h-4 w-4" />
              {isAr ? "تصدير Excel" : "Export Excel"}
            </Button>
          ) : null}
          <QuestionExcelImportButton
            isAr={isAr}
            defaultCategory={category || undefined}
            disabled={importingExcel}
            size="sm"
            templateFilename={`comprehensive-exam-${examId}-questions-template.csv`}
            onImport={handleExcelImport}
            onError={(msg) => showToast(msg, "error")}
          />
          <Button onClick={openManualModal} variant="outline" className="gap-2 rounded-xl">
            <PenLine className="h-4 w-4" />{" "}
            {isAr ? "إضافة سؤال يدوياً" : "Add question manually"}
          </Button>
          <Button
            onClick={() => setShowBankModal(true)}
            className="gap-2 rounded-xl bg-primary"
          >
            <BookOpen className="h-4 w-4" />{" "}
            {isAr ? "استيراد من البنك" : "Import from bank"}
          </Button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center">
          <ListChecks className="mx-auto mb-4 h-12 w-12 text-[#94A3B8]" />
          <p className="text-sm font-medium text-[#64748B]">
            {isAr ? "لا توجد أسئلة بعد" : "No questions yet"}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {isAr
              ? "نفس نموذج إضافة سؤال في بنك الأسئلة"
              : "Same form as adding a question in the question bank"}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <QuestionExcelImportButton
              isAr={isAr}
              defaultCategory={category || undefined}
              disabled={importingExcel}
              templateFilename={`comprehensive-exam-${examId}-questions-template.csv`}
              onImport={handleExcelImport}
              onError={(msg) => showToast(msg, "error")}
            />
            <Button onClick={openManualModal} variant="outline" className="gap-2 rounded-xl">
              <PenLine className="h-4 w-4" />{" "}
              {isAr ? "إضافة يدوياً" : "Add manually"}
            </Button>
            <Button
              onClick={() => setShowBankModal(true)}
              className="gap-2 rounded-xl"
            >
              <Plus className="h-4 w-4" />{" "}
              {isAr ? "استيراد من البنك" : "Import from bank"}
            </Button>
          </div>
        </div>
      ) : (
        <ReorderableQuestionList
          values={questions.map((q) => q.id)}
          onReorder={handleReorderQuestions}
          className="space-y-4"
        >
          {questions.map((q, idx) => {
            const opts = parseOpts(q.options);
            const img = q.questionImageUrl
              ? toSameOriginUploadSrc(
                  resolveImageUrl(q.questionImageUrl, ""),
                ) || q.questionImageUrl
              : "";
            const label = q.questionAr || q.question;
            const showLabel = label && label !== "[image]";
            const canDrag = questions.length > 1;

            const body = (dragControls?: Parameters<typeof BoundQuestionDragHandle>[0]["dragControls"]) => (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex justify-between gap-4">
                  <div className="flex flex-1 gap-2 min-w-0">
                    {dragControls ? (
                      <BoundQuestionDragHandle dragControls={dragControls} isAr={isAr} />
                    ) : null}
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-semibold text-primary">
                        {isAr ? `سؤال ${idx + 1}` : `Q${idx + 1}`}
                      </span>
                      {img ? (
                        <div className="relative mt-2 mb-2 h-28 w-full max-w-md overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                          <Image
                            src={img}
                            alt=""
                            fill
                            className="object-contain"
                            unoptimized
                          />
                          <span className="absolute bottom-1 start-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                            <ImageIcon className="inline h-3 w-3" />{" "}
                            {isAr ? "صورة" : "Image"}
                          </span>
                        </div>
                      ) : null}
                      {showLabel ? (
                        <p className="mt-1 text-sm font-medium text-[#0F172A]">
                          {label}
                        </p>
                      ) : null}
                      {opts.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {opts.map((o) => (
                            <li
                              key={String(o.id)}
                              className="flex items-center gap-2 text-sm text-[#64748B]"
                            >
                              {String(o.id) === q.correctAnswer ? (
                                <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 text-[#CBD5E1]" />
                              )}
                              {o.textAr || o.text || "—"}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-violet-50 hover:text-violet-600"
                      title={isAr ? "تعديل" : "Edit"}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q.id)}
                      disabled={deletingId === q.id}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      {deletingId === q.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );

            if (!canDrag) {
              return <div key={q.id}>{body()}</div>;
            }

            return (
              <ReorderableQuestionItem key={q.id} value={q.id}>
                {(dragControls) => body(dragControls)}
              </ReorderableQuestionItem>
            );
          })}
        </ReorderableQuestionList>
      )}

      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-bold">
                  {isAr ? "إضافة سؤال يدوياً" : "Add question manually"}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "نفس نموذج إضافة سؤال في بنك الأسئلة"
                    : "Same form as the question bank"}
                </p>
              </div>
              <button
                onClick={closeManualModal}
                className="rounded-lg p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    {isAr ? "التصنيف" : "Category"} *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                  >
                    <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                    {QUESTION_BANK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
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
                        onClick={() => setDifficulty(d)}
                        className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                          difficulty === d
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-[#E2E8F0]"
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
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
                  className="gap-2 rounded-xl border-primary text-primary"
                >
                  <Plus className="h-4 w-4" />
                  {isAr ? "إضافة سؤال آخر" : "Add another question"}
                </Button>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t p-5 flex-wrap">
              <Button variant="outline" onClick={closeManualModal} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleAddManual} disabled={savingManual} className="rounded-xl">
                {savingManual ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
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

      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-bold">
                  {isAr ? "تعديل السؤال" : "Edit question"}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "نفس نموذج إضافة سؤال في بنك الأسئلة"
                    : "Same form as the question bank"}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-lg p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    {isAr ? "التصنيف" : "Category"} *
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                  >
                    <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                    {QUESTION_BANK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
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
                        onClick={() => setEditDifficulty(d)}
                        className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                          editDifficulty === d
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-[#E2E8F0]"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <MathapexManualQuestionFields
                value={editForm}
                onChange={setEditForm}
                isAr={isAr}
                uploadScope={uploadScope}
              />
              <AnswerExplanationFields
                value={editAnswerExplanation}
                onChange={setEditAnswerExplanation}
                isAr={isAr}
                uploadScope={uploadScope}
              />
            </div>
            <div className="flex justify-end gap-2 border-t p-5 flex-wrap">
              <Button variant="outline" onClick={closeEditModal} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSaveEdit} disabled={savingEdit} className="rounded-xl">
                {savingEdit ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isAr ? (
                  "حفظ التعديلات"
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {showBankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-bold">
                  {isAr ? "بنك الأسئلة" : "Question Bank"}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "اختر الأسئلة لإضافتها للامتحان الشامل"
                    : "Select questions to add to this exam"}
                </p>
              </div>
              <button
                onClick={() => setShowBankModal(false)}
                className="rounded-lg p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <QuestionBankNestedFolderPicker
                folders={bankFolders as Array<{ id: string; name: string; parentId?: string | null; order?: number | null; _count?: { items?: number } }>}
                items={bankItems}
                selectedIds={selectedBankIds}
                onToggle={toggleBank}
                onBulkSelect={bulkSelectBank}
                onReorderFolder={handleReorderBankFolder}
                isAr={isAr}
                maxHeight="max-h-[50vh]"
                emptyMessage={isAr ? "لا توجد أسئلة في البنك" : "No questions in bank"}
              />
            </div>
            <div className="flex items-center justify-between border-t p-5">
              <span className="text-sm text-[#64748B]">
                {selectedBankIds.size} {isAr ? "محدد" : "selected"}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowBankModal(false)}
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  onClick={handleImport}
                  disabled={importing || selectedBankIds.size === 0}
                >
                  {importing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isAr ? (
                    "إضافة للامتحان الشامل"
                  ) : (
                    "Add to exam"
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
