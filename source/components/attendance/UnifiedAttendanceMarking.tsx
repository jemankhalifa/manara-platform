"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useApi, api } from "@/hooks/use-api";

type RoleMode = "admin" | "teacher" | "instructor";
type MarkingStatus = "present" | "absent" | "late" | "excused";
type ChapterLesson = { id: string; title?: string; titleAr?: string };
type CourseChapter = { id: string; title?: string; titleAr?: string; lessons: ChapterLesson[] };

const statusOptions: Array<{ value: MarkingStatus; labelAr: string; labelEn: string; activeClass: string }> = [
  { value: "present", labelAr: "حاضر", labelEn: "Present", activeClass: "bg-[#059669] text-white" },
  { value: "absent", labelAr: "غائب", labelEn: "Absent", activeClass: "bg-red-500 text-white" },
  { value: "late", labelAr: "متأخر", labelEn: "Late", activeClass: "bg-[#F59E0B] text-white" },
  { value: "excused", labelAr: "بعذر", labelEn: "Excused", activeClass: "bg-[#6366F1] text-white" },
];

function asId(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function normalizeLessons(rawLessons: unknown): ChapterLesson[] {
  if (!Array.isArray(rawLessons)) return [];
  return rawLessons
    .map((raw: any) => {
      const id = asId(raw?.id ?? raw?.lesson_id ?? raw?.lessonId);
      if (!id) return null;
      return {
        id,
        title: typeof raw?.title === "string" ? raw.title : typeof raw?.name === "string" ? raw.name : undefined,
        titleAr: typeof raw?.titleAr === "string" ? raw.titleAr : typeof raw?.nameAr === "string" ? raw.nameAr : undefined,
      } as ChapterLesson;
    })
    .filter(Boolean) as ChapterLesson[];
}

function normalizeChapters(input: unknown): CourseChapter[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((raw: any) => {
      const id = asId(raw?.id ?? raw?.chapter_id ?? raw?.chapterId ?? raw?.section_id ?? raw?.sectionId);
      if (!id) return null;
      const lessons = normalizeLessons(
        raw?.lessons ?? raw?.lessonList ?? raw?.chapterLessons ?? raw?.data?.lessons ?? raw?.items
      );
      return {
        id,
        title: typeof raw?.title === "string" ? raw.title : typeof raw?.name === "string" ? raw.name : undefined,
        titleAr: typeof raw?.titleAr === "string" ? raw.titleAr : typeof raw?.nameAr === "string" ? raw.nameAr : undefined,
        lessons,
      } as CourseChapter;
    })
    .filter(Boolean) as CourseChapter[];
}

export default function UnifiedAttendanceMarking({ role }: { role: RoleMode }) {
  const { locale } = useI18n();
  const { showToast } = useStore();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");

  const { data: coursesRes, loading: coursesLoading } = useApi(() => {
    if (role === "admin") return api.getAdminAttendanceCourses();
    if (role === "teacher") return api.getTeacherAssignedCourses();
    return api.getInstructorCourses();
  });

  const courses = useMemo(() => (Array.isArray(coursesRes) ? coursesRes : []), [coursesRes]) as Array<{
    id: string;
    title?: string;
    titleAr?: string;
    chapters?: Array<{ id: string; title?: string; titleAr?: string; lessons?: Array<{ id: string; title?: string; titleAr?: string }> }>;
  }>;

  const [selectedCourseId, setSelectedCourseId] = useState("");
  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) setSelectedCourseId(courses[0].id);
  }, [courses, selectedCourseId]);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId),
    [courses, selectedCourseId]
  );

  const { data: chaptersRes, loading: chaptersLoading } = useApi(
    () => {
      if (!selectedCourseId) return Promise.resolve({ success: true, data: [] });
      if (role === "admin") return api.getAdminAttendanceChapters(selectedCourseId);
      if (role === "instructor") return api.getInstructorCourseChapters(selectedCourseId);
      // Teacher courses payload already includes chapters/lessons.
      return Promise.resolve({ success: true, data: selectedCourse?.chapters ?? [] });
    },
    { immediate: !!selectedCourseId, deps: [selectedCourseId, role, selectedCourse] }
  );

  const chapters = useMemo<CourseChapter[]>(() => {
    const raw = chaptersRes as any;
    if (Array.isArray(raw)) return normalizeChapters(raw);
    if (Array.isArray(raw?.data)) return normalizeChapters(raw.data);
    if (Array.isArray(raw?.chapters)) return normalizeChapters(raw.chapters);
    if (Array.isArray(raw?.data?.chapters)) return normalizeChapters(raw.data.chapters);
    return [];
  }, [chaptersRes]);

  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState("");

  useEffect(() => {
    if (chapters.length === 0) {
      setSelectedChapterId("");
      setSelectedLessonId("");
      return;
    }
    if (!selectedChapterId || !chapters.some((ch) => ch.id === selectedChapterId)) {
      const first = chapters[0];
      setSelectedChapterId(first.id);
      setSelectedLessonId(first.lessons?.[0]?.id || "");
    }
  }, [chapters, selectedChapterId]);

  const selectedChapter = chapters.find((c) => c.id === selectedChapterId);
  const lessons = selectedChapter?.lessons ?? [];
  useEffect(() => {
    if (!lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(lessons[0]?.id || "");
    }
  }, [lessons, selectedLessonId]);

  const { data: studentsRes, loading: studentsLoading, refetch: refetchStudents } = useApi(
    () => (selectedCourseId ? api.getCourseAttendanceStudents(selectedCourseId) : Promise.resolve({ success: true, data: { students: [] } })),
    { immediate: !!selectedCourseId, deps: [selectedCourseId] }
  );

  const students = useMemo(() => {
    const rows = (studentsRes as { students?: any[] } | undefined)?.students;
    return Array.isArray(rows) ? rows : [];
  }, [studentsRes]);

  const [statuses, setStatuses] = useState<Record<string, MarkingStatus>>({});
  useEffect(() => {
    const next: Record<string, MarkingStatus> = {};
    for (const s of students) next[s.student_id] = "present";
    setStatuses(next);
  }, [students]);

  const [saving, setSaving] = useState(false);
  const onSave = async () => {
    if (!selectedCourseId || !selectedLessonId) {
      showToast(isAr ? "اختر الدرس أولاً" : "Please select a lesson first", "error");
      return;
    }
    if (students.length === 0) return;
    setSaving(true);
    try {
      const payload = students.map((s: any) => ({
        student_id: s.student_id,
        status: statuses[s.student_id] || "present",
      }));
      const res = await api.markCourseAttendanceBulk({
        course_id: selectedCourseId,
        lesson_id: selectedLessonId,
        section_id: selectedChapterId || undefined,
        students: payload,
      });
      if (res?.success) {
        showToast(isAr ? "تم حفظ الحضور بنجاح" : "Attendance saved successfully", "success");
        refetchStudents();
      } else {
        showToast(res?.message || (isAr ? "فشل حفظ الحضور" : "Failed to save attendance"), "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E2E8F0]/80 bg-white p-5 shadow-sm space-y-4">
      <h3 className="text-lg font-bold text-[#0F172A]">{isAr ? "تسجيل الحضور حسب الدرس" : "Lesson attendance marking"}</h3>
      <div className="grid sm:grid-cols-3 gap-3">
        <select
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
          disabled={coursesLoading || courses.length === 0}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.titleAr || c.title || c.id : c.title || c.titleAr || c.id}
            </option>
          ))}
        </select>
        <select
          value={selectedChapterId}
          onChange={(e) => setSelectedChapterId(e.target.value)}
          disabled={chaptersLoading || chapters.length === 0}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        >
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {isAr ? ch.titleAr || ch.title || ch.id : ch.title || ch.titleAr || ch.id}
            </option>
          ))}
        </select>
        <select
          value={selectedLessonId}
          onChange={(e) => setSelectedLessonId(e.target.value)}
          disabled={lessons.length === 0}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {isAr ? l.titleAr || l.title || l.id : l.title || l.titleAr || l.id}
            </option>
          ))}
        </select>
      </div>

      {studentsLoading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ تحميل الطلاب..." : "Loading students..."}</p>
      ) : students.length === 0 ? (
        <p className="text-sm text-[#64748B]">{isAr ? "لا يوجد طلاب في هذا المقرر" : "No students found in this course"}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0]">
                <th className="py-2 text-start">{isAr ? "الطالب" : "Student"}</th>
                <th className="py-2 text-center">{isAr ? "الحالة" : "Status"}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s: any) => {
                const sid = s.student_id;
                return (
                  <tr key={sid} className="border-b border-[#E2E8F0]/60 last:border-0">
                    <td className="py-3">{s.student_name || s.student_email || sid}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {statusOptions.map((opt) => {
                          const active = (statuses[sid] || "present") === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setStatuses((prev) => ({ ...prev, [sid]: opt.value }))}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${active ? opt.activeClass : "bg-[#F1F5F9] text-[#64748B]"}`}
                            >
                              {isAr ? opt.labelAr : opt.labelEn}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <button
        type="button"
        onClick={onSave}
        disabled={saving || students.length === 0}
        className="px-6 py-2.5 rounded-xl bg-[#059669] text-white text-sm font-bold disabled:opacity-60"
      >
        {saving ? (isAr ? "جارٍ الحفظ..." : "Saving...") : isAr ? "حفظ الحضور" : "Save attendance"}
      </button>
    </section>
  );
}

