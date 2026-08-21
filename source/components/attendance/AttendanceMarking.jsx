"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function AttendanceMarking({ lessonId, courseId, sectionId }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const res =
        (await api.getInstructorStudents({ courseId })) ||
        (await api.getAdminAttendanceEnrollments(courseId));
      if (!mounted) return;
      if (res?.success) {
        const rows = Array.isArray(res.data) ? res.data : [];
        setStudents(rows.map((s) => ({
          student_id: s.userId || s.user?.id,
          name: s.user?.name || "",
          student_type: "offline",
          status: "حضر",
        })));
      }
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [courseId]);

  const updateStudent = (idx, key, value) => {
    setStudents((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [key]: value };
      return copy;
    });
  };

  const createSession = async () => {
    setMessage(null);
    const res = await api.request("/attendance/session/create", {
      method: "POST",
      body: { lesson_id: lessonId, duration: 60 },
    });
    if (res?.success) {
      setSession(res.data);
      setMessage({ type: "success", text: "تم إنشاء جلسة الحضور بنجاح" });
    } else {
      setMessage({ type: "error", text: res?.message || "فشل إنشاء الجلسة" });
    }
  };

  const submitAttendance = async () => {
    setMessage(null);
    const res = await api.request("/attendance/mark", {
      method: "POST",
      body: {
        lesson_id: lessonId,
        course_id: courseId,
        section_id: sectionId,
        students,
      },
    });
    if (res?.success) {
      setMessage({ type: "success", text: res.message || "تم حفظ الحضور بنجاح" });
    } else {
      setMessage({ type: "error", text: res?.message || "فشل حفظ الحضور" });
    }
  };

  return (
    <div dir="rtl" style={{ fontFamily: "var(--font-cairo)" }} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="rounded bg-blue-600 px-4 py-2 text-white" onClick={createSession}>
          إنشاء جلسة أونلاين
        </button>
        <button className="rounded bg-green-600 px-4 py-2 text-white" onClick={submitAttendance}>
          حفظ الحضور
        </button>
      </div>

      {session?.session_code ? (
        <div className="rounded border border-blue-200 bg-blue-50 p-4 text-center">
          <div className="text-sm text-blue-700">كود الجلسة</div>
          <div style={{ fontSize: 32, letterSpacing: 4, color: "#2196f3", fontWeight: 700 }}>
            {session.session_code}
          </div>
        </div>
      ) : null}

      {message ? (
        <div className={`rounded p-3 text-white ${message.type === "success" ? "bg-green-600" : "bg-red-600"}`}>
          {message.text}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded border">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2">اسم الطالب</th>
              <th className="border p-2">نوع الطالب</th>
              <th className="border p-2">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="p-4 text-center">جاري التحميل...</td>
              </tr>
            ) : (
              students.map((s, i) => (
                <tr key={`${s.student_id}-${i}`} className="hover:bg-gray-50">
                  <td className="border p-2">{s.name}</td>
                  <td className="border p-2">
                    <select
                      className="rounded border p-1"
                      value={s.student_type}
                      onChange={(e) => updateStudent(i, "student_type", e.target.value)}
                    >
                      <option value="offline">حضوري</option>
                      <option value="online">أونلاين</option>
                    </select>
                  </td>
                  <td className="border p-2">
                    {["حضر", "غياب", "تأخر", "عذر"].map((st) => (
                      <label key={st} className="ml-3 inline-flex items-center gap-1">
                        <input
                          type="radio"
                          checked={s.status === st}
                          onChange={() => updateStudent(i, "status", st)}
                        />
                        <span>{st}</span>
                      </label>
                    ))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

