"use client";

import { useEffect, useMemo, useState } from "react";
import api, { getApiBase } from "@/lib/api";

const STATUS_COLORS = {
  "حضر": "bg-green-100 text-green-700",
  "غياب": "bg-red-100 text-red-700",
  "تأخر": "bg-orange-100 text-orange-700",
  "عذر": "bg-purple-100 text-purple-700",
};

export default function AttendanceReport({ courseId }) {
  const [filters, setFilters] = useState({
    student_type: "",
    status: "",
    date_from: "",
    date_to: "",
  });
  const [loading, setLoading] = useState(false);
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState({ total: 0, breakdown: { حاضر: 0, غياب: 0, تأخر: 0, عذر: 0 } });

  const queryString = useMemo(() => {
    const q = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    return q.toString();
  }, [filters]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const res = await api.request(`/attendance/course/${courseId}${queryString ? `?${queryString}` : ""}`);
      if (!mounted) return;
      if (res?.success) {
        setAttendance(res.data?.attendance || []);
        setStats(res.data?.stats || stats);
      }
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [courseId, queryString]);

  const exportCsv = () => {
    window.open(`${getApiBase()}/attendance/export/${courseId}?format=csv`, "_blank");
  };

  const cardData = [
    { title: "إجمالي السجلات", value: stats.total, color: "border-blue-500" },
    { title: "حضر", value: stats.breakdown?.["حضر"] || 0, color: "border-green-500" },
    { title: "غياب", value: stats.breakdown?.["غياب"] || 0, color: "border-red-500" },
    { title: "تأخر", value: stats.breakdown?.["تأخر"] || 0, color: "border-orange-500" },
    { title: "عذر", value: stats.breakdown?.["عذر"] || 0, color: "border-purple-500" },
  ];

  return (
    <div dir="rtl" style={{ fontFamily: "var(--font-cairo)" }} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cardData.map((c) => (
          <div key={c.title} className={`rounded border-l-4 bg-white p-4 shadow-sm ${c.color}`}>
            <div className="text-sm text-gray-500">{c.title}</div>
            <div className="text-2xl font-bold">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded border bg-gray-50 p-3">
        <select className="rounded border p-2" onChange={(e) => setFilters((f) => ({ ...f, student_type: e.target.value }))}>
          <option value="">نوع الطالب</option>
          <option value="online">أونلاين</option>
          <option value="offline">حضوري</option>
        </select>
        <select className="rounded border p-2" onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">الحالة</option>
          <option value="حضر">حضر</option>
          <option value="غياب">غياب</option>
          <option value="تأخر">تأخر</option>
          <option value="عذر">عذر</option>
        </select>
        <input type="date" className="rounded border p-2" onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))} />
        <input type="date" className="rounded border p-2" onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))} />
        <button className="rounded bg-blue-600 px-4 py-2 text-white" onClick={exportCsv}>تصدير CSV</button>
      </div>

      <div className="overflow-x-auto rounded border">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2">اسم الطالب</th>
              <th className="border p-2">الدرس</th>
              <th className="border p-2">النوع</th>
              <th className="border p-2">الحالة</th>
              <th className="border p-2">التاريخ</th>
              <th className="border p-2">ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-4 text-center">جاري التحميل...</td></tr>
            ) : (
              attendance.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="border p-2">{row.student_name}</td>
                  <td className="border p-2">{row.lesson_title || "-"}</td>
                  <td className="border p-2">{row.student_type}</td>
                  <td className="border p-2">
                    <span className={`rounded px-2 py-1 text-sm ${STATUS_COLORS[row.status] || "bg-gray-100 text-gray-700"}`}>{row.status}</span>
                  </td>
                  <td className="border p-2">{new Date(row.attendance_time).toLocaleString("ar-EG")}</td>
                  <td className="border p-2">{row.notes || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

