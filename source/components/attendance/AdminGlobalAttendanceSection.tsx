"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useApi, api } from "@/hooks/use-api";
import AttendanceRecordsView from "@/components/attendance/AttendanceRecordsView";

export default function AdminGlobalAttendanceSection() {
  const { locale } = useI18n();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");

  const [courseId, setCourseId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [page, setPage] = useState("1");

  const { data, loading, error, refetch } = useApi(
    () =>
      api.getAdminAttendanceAllRecords({
        course_id: courseId || undefined,
        chapter_id: chapterId || undefined,
        lesson_id: lessonId || undefined,
        student_id: studentId || undefined,
        instructor_id: instructorId || undefined,
        teacher_id: teacherId || undefined,
        page,
        limit: "50",
      }),
    { deps: [courseId, chapterId, lessonId, studentId, instructorId, teacherId, page] }
  );

  const { data: coursesRes } = useApi(() => api.getAdminAttendanceCourses(), { deps: [] });
  const courses = useMemo(
    () => (Array.isArray(coursesRes) ? coursesRes : []) as { id: string; title?: string; titleAr?: string }[],
    [coursesRes]
  );

  const { data: chaptersRes } = useApi(
    () => (courseId ? api.getAdminCourseChapters(courseId) : Promise.resolve({ success: false })),
    { immediate: !!courseId, deps: [courseId] }
  );

  const chapters = useMemo(() => {
    const raw = chaptersRes as unknown;
    if (Array.isArray(raw)) return raw as { id: string; title?: string; titleAr?: string; lessons?: { id: string }[] }[];
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown[] }).chapters)) {
      return (raw as { chapters: { id: string; title?: string; titleAr?: string; lessons?: { id: string }[] }[] }).chapters;
    }
    return [];
  }, [chaptersRes]);

  const rows = useMemo(() => {
    const pack = data as { records?: Record<string, unknown>[]; total?: number };
    if (Array.isArray(pack?.records)) return pack.records;
    return [];
  }, [data]);

  const total = (data as { total?: number })?.total ?? rows.length;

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
          {isAr ? "سجل الحضور (كل المقررات)" : "All attendance records"}
        </h3>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "تصفية حسب المقرر، الفصل، الدرس، الطالب، معرف مدرّس المقرر، أو معرف المعلّم."
            : "Filter by course, chapter, lesson, student, course instructor, or assigned teacher."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <select
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setChapterId("");
            setLessonId("");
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
          onChange={(e) => setLessonId(e.target.value)}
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
          onChange={(e) => setStudentId(e.target.value)}
          placeholder={isAr ? "معرف المستخدم للطالب" : "Student user ID"}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        />
        <input
          value={instructorId}
          onChange={(e) => setInstructorId(e.target.value)}
          placeholder={isAr ? "معرف مدرّس المقرر" : "Course instructor user ID"}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        />
        <input
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
          placeholder={isAr ? "معرف المعلّم (تعيين)" : "Teacher user ID (assignment)"}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={() => {
            setPage("1");
            void refetch();
          }}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          {isAr ? "تطبيق التصفية" : "Apply filters"}
        </button>
        <span className="text-xs text-[#64748B]">
          {isAr ? "الإجمالي: " : "Total: "}
          {total}
        </span>
        <button
          type="button"
          disabled={Number(page) <= 1}
          onClick={() => setPage(String(Number(page) - 1))}
          className="text-sm text-primary disabled:opacity-40"
        >
          {isAr ? "السابق" : "Prev"}
        </button>
        <span className="text-xs text-[#64748B]">
          {isAr ? "صفحة " : "Page "}
          {page}
        </span>
        <button
          type="button"
          onClick={() => setPage(String(Number(page) + 1))}
          className="text-sm text-primary"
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
