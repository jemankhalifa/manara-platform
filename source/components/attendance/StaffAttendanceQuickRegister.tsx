"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import type { UserRole } from "@/lib/store";
import { useApi, api } from "@/hooks/use-api";
import ManualAttendanceByStudentCode from "@/components/attendance/ManualAttendanceByStudentCode";
import LessonSessionCodePanel from "@/components/attendance/LessonSessionCodePanel";

type Props = { role: UserRole };

function normalizeClasses(raw: unknown): Array<{ id: string; name?: string; nameAr?: string }> {
  if (Array.isArray(raw)) return raw as Array<{ id: string; name?: string; nameAr?: string }>;
  if (raw && typeof raw === "object" && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Array<{ id: string; name?: string; nameAr?: string }> }).data;
  }
  return [];
}

function normalizeCourses(raw: unknown): Array<{ id: string; title?: string; titleAr?: string }> {
  if (Array.isArray(raw)) return raw as Array<{ id: string; title?: string; titleAr?: string }>;
  return [];
}

function normalizeChapters(raw: unknown): Array<{ id?: string; title?: string; lessons?: Array<{ id?: string; title?: string; titleAr?: string }> }> {
  if (Array.isArray(raw)) return raw;
  return [];
}

/** Staff-only block: register a student by code (class or course context). */
export default function StaffAttendanceQuickRegister({ role }: Props) {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";

  if (role !== "teacher" && role !== "instructor" && role !== "admin") return null;

  const fullPageHref =
    role === "admin"
      ? "/admin/attendance"
      : role === "teacher"
        ? "/teacher-dashboard/attendance"
        : "/instructor-dashboard/attendance";

  const fullPageLabel = isAr ? "فتح صفحة إدارة الحضور الكاملة" : "Open full attendance management";

  if (role === "teacher") {
    return <TeacherManualBlock isAr={isAr} dir={dir} fullPageHref={fullPageHref} fullPageLabel={fullPageLabel} />;
  }

  if (role === "instructor") {
    return <CourseManualBlock isAr={isAr} dir={dir} mode="instructor" fullPageHref={fullPageHref} fullPageLabel={fullPageLabel} />;
  }

  return <CourseManualBlock isAr={isAr} dir={dir} mode="admin" fullPageHref={fullPageHref} fullPageLabel={fullPageLabel} />;
}

function TeacherManualBlock({
  isAr,
  dir,
  fullPageHref,
  fullPageLabel,
}: {
  isAr: boolean;
  dir: "rtl" | "ltr";
  fullPageHref: string;
  fullPageLabel: string;
}) {
  const { data: classesRes, loading, error } = useApi(() => api.getTeacherClasses());
  const classes = useMemo(() => normalizeClasses(classesRes), [classesRes]);
  const [classId, setClassId] = useState("");

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  return (
    <section
      dir={dir}
      className="rounded-2xl border border-[#0EA5E9]/30 bg-gradient-to-br from-[#F0F9FF] to-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0F172A]">
            {isAr ? "تسجيل حضور الطلاب (معلم)" : "Register student attendance (teacher)"}
          </h3>
          <p className="mt-1 text-sm text-[#64748B]">
            {isAr
              ? "اختر الفصل ثم أدخل كود الطالب لتسجيل حضوره في هذا الفصل."
              : "Pick a class, then enter the student code to mark attendance for that class."}
          </p>
        </div>
        <Link
          href={fullPageHref}
          className="shrink-0 rounded-xl border border-[#0EA5E9]/40 bg-white px-4 py-2 text-sm font-semibold text-[#0369A1] hover:bg-[#E0F2FE]"
        >
          {fullPageLabel}
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ تحميل الفصول…" : "Loading classes…"}</p>
      ) : error ? (
        <p className="text-sm font-medium text-red-700">{error}</p>
      ) : classes.length === 0 ? (
        <p className="text-sm text-[#64748B]">{isAr ? "لا توجد فصول مرتبطة بحسابك." : "No classes found for your account."}</p>
      ) : (
        <>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
            {isAr ? "الفصل" : "Class"}
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1 block w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A]"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.nameAr || c.name || c.id : c.name || c.nameAr || c.id}
                </option>
              ))}
            </select>
          </label>
          <ManualAttendanceByStudentCode
            classId={classId || undefined}
            title={isAr ? "تسجيل يدوي بكود الطالب" : "Manual registration by student code"}
            subtitle={
              isAr
                ? "يُسجّل حضور الطالب في الفصل المحدد فقط."
                : "Marks attendance for the selected class only."
            }
          />
        </>
      )}
    </section>
  );
}

function CourseManualBlock({
  isAr,
  dir,
  mode,
  fullPageHref,
  fullPageLabel,
}: {
  isAr: boolean;
  dir: "rtl" | "ltr";
  mode: "instructor" | "admin";
  fullPageHref: string;
  fullPageLabel: string;
}) {
  const coursesFetcher =
    mode === "admin"
      ? () => api.getAdminAttendanceCourses()
      : () => api.getInstructorCourses();

  const { data: coursesRes, loading: coursesLoading, error: coursesError } = useApi(coursesFetcher);
  const courses = useMemo(() => normalizeCourses(coursesRes), [coursesRes]);
  const [courseId, setCourseId] = useState("");
  const [lessonId, setLessonId] = useState("");

  useEffect(() => {
    if (!courseId && courses.length > 0) setCourseId(courses[0].id);
  }, [courses, courseId]);

  const chaptersFetcher = () =>
    courseId
      ? mode === "admin"
        ? api.getAdminCourseChapters(courseId)
        : api.getInstructorCourseChapters(courseId)
      : Promise.resolve({ success: true, data: [] });

  const { data: chaptersRes, loading: chaptersLoading } = useApi(chaptersFetcher, {
    immediate: !!courseId,
    deps: [courseId, mode],
  });

  const chapters = useMemo(() => normalizeChapters(chaptersRes), [chaptersRes]);

  const lessonOptions = useMemo(() => {
    const out: { id: string; label: string }[] = [];
    for (const ch of chapters) {
      const lessons = ch.lessons ?? [];
      const chTitle = (isAr ? (ch as { titleAr?: string }).titleAr : undefined) || ch.title || "";
      for (const L of lessons) {
        if (!L?.id) continue;
        const lt = (isAr ? L.titleAr : undefined) || L.title || L.id;
        out.push({ id: L.id, label: chTitle ? `${chTitle} — ${lt}` : lt });
      }
    }
    return out;
  }, [chapters, isAr]);

  const chapterIdForLesson = useMemo(() => {
    for (const ch of chapters) {
      if ((ch.lessons ?? []).some((l: { id?: string }) => l.id === lessonId)) return ch.id ?? "";
    }
    return "";
  }, [chapters, lessonId]);

  const roleLabel =
    mode === "admin"
      ? isAr
        ? "مسؤول"
        : "Admin"
      : isAr
        ? "مدرّس مقرر"
        : "Instructor";

  return (
    <section
      dir={dir}
      className="rounded-2xl border border-[#059669]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0F172A]">
            {isAr ? `تسجيل حضور الطلاب (${roleLabel})` : `Register student attendance (${roleLabel})`}
          </h3>
          <p className="mt-1 text-sm text-[#64748B]">
            {isAr
              ? "اختر المقرر والدرس (مطلوب لكود الطالب) ثم أدخل كود الطالب أو أنشئ كود جلسة."
              : "Select course and lesson (required for student code), then enter the student code or generate a session code."}
          </p>
        </div>
        <Link
          href={fullPageHref}
          className="shrink-0 rounded-xl border border-[#059669]/40 bg-white px-4 py-2 text-sm font-semibold text-[#047857] hover:bg-[#D1FAE5]"
        >
          {fullPageLabel}
        </Link>
      </div>

      {coursesLoading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ تحميل المقررات…" : "Loading courses…"}</p>
      ) : coursesError ? (
        <p className="text-sm font-medium text-red-700">{coursesError}</p>
      ) : courses.length === 0 ? (
        <p className="text-sm text-[#64748B]">
          {isAr ? "لا توجد مقررات متاحة لتسجيل الحضور." : "No courses available for attendance."}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
            {isAr ? "المقرر" : "Course"}
            <select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setLessonId("");
              }}
              className="mt-1 block w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.titleAr || c.title || c.id : c.title || c.titleAr || c.id}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
            {isAr ? "الدرس" : "Lesson"}
            <select
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              disabled={chaptersLoading}
              className="mt-1 block w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] disabled:opacity-60"
            >
              <option value="">{isAr ? "— بدون درس محدد —" : "— No specific lesson —"}</option>
              {lessonOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {courses.length > 0 && courseId && lessonId ? (
        <LessonSessionCodePanel
          lessonId={lessonId}
          locale={isAr ? "ar" : "en"}
          title={isAr ? "توليد كود جلسة للطلاب" : "Generate session code for students"}
          subtitle={
            isAr
              ? "شارك الكود مع الطلاب ليسجّلوا حضورهم بأنفسهم."
              : "Share the code so students can check in for this lesson."
          }
        />
      ) : null}

      {courses.length > 0 && courseId ? (
        <ManualAttendanceByStudentCode
          courseId={courseId}
          lessonId={lessonId || undefined}
          chapterId={chapterIdForLesson || undefined}
          title={isAr ? "تسجيل يدوي بكود الطالب" : "Manual registration by student code"}
          subtitle={
            isAr
              ? "اختر الدرس أولاً — يُسجّل حضور الطالب في ذلك الدرس."
              : "Select a lesson first — attendance is recorded for that lesson."
          }
        />
      ) : null}
    </section>
  );
}
