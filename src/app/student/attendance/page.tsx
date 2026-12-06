"use client";

import { useEffect, useState } from "react";
import { Card, Badge, EmptyState, Spinner } from "@/components/ui";

type AttendanceData = {
  summary: { present: number; absent: number; late: number; excused: number; total: number };
  percentage: number | null;
  history: { id: string; date: string; status: string; note: string | null; className: string }[];
};

export default function StudentAttendancePage() {
  const [data, setData] = useState<AttendanceData | null>(null);

  useEffect(() => {
    fetch("/api/student/attendance").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Attendance</h1>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Attendance Rate</p><p className="mt-1 text-2xl font-bold text-slate-900">{data.percentage ?? "-"}{data.percentage != null && "%"}</p></Card>
        <Card><p className="text-sm text-slate-500">Present</p><p className="mt-1 text-2xl font-bold text-emerald-600">{data.summary.present}</p></Card>
        <Card><p className="text-sm text-slate-500">Absent</p><p className="mt-1 text-2xl font-bold text-rose-600">{data.summary.absent}</p></Card>
        <Card><p className="text-sm text-slate-500">Late</p><p className="mt-1 text-2xl font-bold text-amber-600">{data.summary.late}</p></Card>
      </div>

      <Card>
        <h2 className="font-semibold text-slate-900">History</h2>
        {data.history.length === 0 ? (
          <EmptyState title="No attendance records yet" />
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Date</th><th className="py-2">Class</th><th className="py-2">Status</th></tr>
            </thead>
            <tbody>
              {data.history.map((h) => (
                <tr key={h.id} className="border-t border-slate-50">
                  <td className="py-2">{h.date}</td>
                  <td className="py-2">{h.className}</td>
                  <td className="py-2">
                    <Badge color={h.status === "present" ? "green" : h.status === "absent" ? "red" : "yellow"}>{h.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
