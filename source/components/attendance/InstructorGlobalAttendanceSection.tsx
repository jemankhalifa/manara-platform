"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useApi, api } from "@/hooks/use-api";
import AttendanceRecordsView from "@/components/attendance/AttendanceRecordsView";

const PAGE_SIZE = 50;

type DashboardRole = "instructor" | "teacher";

type ChapterRow = {
  id: string;
  title?: string;
  titleAr?: string;
  lessons?: { id: string; title?: string; titleAr?: string }[];
};

type CourseRow = {
  id: string;
  title?: string;
  titleAr?: string;
  chapters?: ChapterRow[];
};

function normalizeCourses(raw: unknown, variant: DashboardRole): CourseRow[] {
  if (variant === "instructor") {
    const list = Array.isArray((raw as { data?: unknown })?.data)
      ? (raw as { data: unknown[] }).data
      : Array.isArray(raw)
        ? raw
        : [];
    return list as CourseRow[];
  }
  return Array.isArray(raw) ? (raw as CourseRow[]) : [];
}

/** Global attendance log for instructors/teachers — same filters as admin except no cross-instructor ID fields. */
export default function InstructorGlobalAttendanceSection() {
  const { locale } = useI18n();
  const { user } = useStore();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");
  const variant: DashboardRole = user?.role === "teacher" ? "teacher" : "instructor";

  const [courseId, setCourseId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [page, setPage] = useState(1);

  const { data: instructorCoursesRes } = useApi(() => api.getInstructorCourses(), {
    immediate: variant === "instructor",
    deps: [variant],
  });

  const { data: teacherCoursesRes } = useApi(() => api.getTeacherAssignedCourses(), {
    immediate: variant === "teacher",
    deps: [variant],
  });

  const courses = useMemo(() => {
    const raw = variant === "instructor" ? instructorCoursesRes : teacherCoursesRes;
    return normalizeCourses(raw, variant);
  }, [instructorCoursesRes, teacherCoursesRes, variant]);

  const { data: instructorChaptersRes } = useApi(
    () =>
      variant === "instructor" && courseId
        ? api.getInstructorCourseChapters(courseId)
        : Promise.resolve({ success: false } as { success: boolean }),
    { immediate: variant === "instructor" && !!courseId, deps: [courseId, variant] }
  );

  const chapters = useMemo((): ChapterRow[] => {
    if (variant === "teacher") {
      const c = courses.find((x) => x.id === courseId);
      return c?.chapters ?? [];
    }
    const raw = instructorChaptersRes as unknown;
    if (Array.isArray(raw)) return raw as ChapterRow[];
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown[] }).chapters)) {
      return (raw as { chapters: ChapterRow[] }).chapters;
    }
    return [];
  }, [instructorChaptersRes, variant, courseId, courses]);

  const { data, loading, error, refetch } = useApi(
    () =>
      api.getAttendanceTeachingRecords({
        course_id: courseId || undefined,
        chapter_id: chapterId || undefined,
        lesson_id: lessonId || undefined,
        student_id: studentId.trim() || undefined,
      }),
    { deps: [courseId, chapterId, lessonId, studentId] }
  );

  const allRows = useMemo(() => {
    const att = (data as { attendance?: unknown[] })?.attendance;
    if (Array.isArray(att)) return att as Record<string, unknown>[];
    return [];
  }, [data]);

  const total = allRows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = useMemo(() => {
    const p = Math.max(1, safePage);
    const start = (p - 1) * PAGE_SIZE;
    return allRows.slice(start, start + PAGE_SIZE);
  }, [allRows, safePage]);

  const columns = useMemo(
    () => [
      { key: "student_name", labelAr: "الطالب", labelEn: "Student" },
      { key: "instructor_name", labelAr: "المدرّس", labelEn: "Instructor" },
      { key: "course_title", labelAr: "المقرر", labelEn: "Course" },
      { key: "chapter_title", labelAr: "الفصل", labelEn: "Chapter" },
      { key: "lesson_title", labelAr: "الدرس", labelEn: "Lesson" },
      { key: "status", labelAr: "الحالة", labelEn: "Status" },
      { key: "recorded_at", labelAr: "الوقت", labelEn: "Time", format: "date" as const },
      { key: "source", labelAr: "المصدر", labelEn: "Source" },
      { key: "marked_by_name", labelAr: "سجّل", labelEn: "Marked by" },
    ],
    []
  );

  return (
    <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-bold text-[#0F172A]">
          {isAr ? "سجل الحضور (مقرراتي)" : "All attendance records (my courses)"}
        </h3>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "تصفية حسب المقرر، الفصل، الدرس، أو معرف الطالب. يظهر فقط الحضور للمقررات التي تملك صلاحية عليها."
            : "Filter by course, chapter, lesson, or student ID. Only courses you instruct or are assigned to."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <select
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setChapterId("");
            setLessonId("");
            setPage(1);
          }}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        >
          <option value="">{isAr ? "كل المقررات" : "All courses"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.titleAr || c.title : c.title || c.titleAr}
            </option>
          ))}
        </select>
        <select
          value={chapterId}
          onChange={(e) => {
            setChapterId(e.target.value);
            setLessonId("");
            setPage(1);
          }}
          disabled={!courseId}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">{isAr ? "كل الفصول" : "All chapters"}</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.titleAr || ch.title}
            </option>
          ))}
        </select>
        <select
          value={lessonId}
          onChange={(e) => {
            setLessonId(e.target.value);
            setPage(1);
          }}
          disabled={!courseId}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">{isAr ? "كل الدروس" : "All lessons"}</option>
          {chapters.flatMap((ch) =>
            (ch.lessons ?? []).map((L) => (
              <option key={L.id} value={L.id}>
                {(ch.title || "") + " — " + (L as { title?: string }).title}
              </option>
            ))
          )}
        </select>
        <input
          value={studentId}
          onChange={(e) => {
            setStudentId(e.target.value);
            setPage(1);
          }}
          placeholder={isAr ? "معرف المستخدم للطالب" : "Student user ID"}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm sm:col-span-2"
        />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={() => {
            setPage(1);
            void refetch();
          }}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          {isAr ? "تطبيق التصفية" : "Apply filters"}
        </button>
        <span className="text-xs text-[#64748B]">
          {isAr ? "الإجمالي: " : "Total: "}
          {total}
          {total >= 500 ? (isAr ? " (حد أقصى 500)" : " (max 500)") : null}
        </span>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="text-sm text-primary disabled:opacity-40"
        >
          {isAr ? "السابق" : "Prev"}
        </button>
        <span className="text-xs text-[#64748B]">
          {isAr ? "صفحة " : "Page "}
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="text-sm text-primary disabled:opacity-40"
        >
          {isAr ? "التالي" : "Next"}
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ التحميل…" : "Loading…"}</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : (
        <AttendanceRecordsView rows={rows} locale={isAr ? "ar" : "en"} columns={columns} />
      )}
    </section>
  );
}
