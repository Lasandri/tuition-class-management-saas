"use client";

import { useEffect, useState } from "react";
import { Select, Card, Badge, EmptyState, Spinner } from "@/components/ui";

type ClassItem = { id: string; name: string };
type AttendanceRow = {
  studentId: string;
  fullName: string;
  studentCode: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  percentage: number;
};
type PaymentReport = {
  period: string;
  totalCollected: string;
  paidCount: number;
  partialCount: number;
  pendingCount: number;
  unpaidStudents: number;
  totalActiveStudents: number;
};

export default function ReportsPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [classId, setClassId] = useState("");
  const [attendanceReport, setAttendanceReport] = useState<AttendanceRow[] | null>(null);
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [paymentReport, setPaymentReport] = useState<PaymentReport | null>(null);

  useEffect(() => {
    fetch("/api/classes?status=active")
      .then((r) => r.json())
      .then((data) => {
        setClasses(data);
        if (data.length > 0) setClassId(data[0].id);
      });
  }, []);

  useEffect(() => {
    if (!classId) return;
    setAttendanceReport(null);
    fetch(`/api/attendance/report?classId=${classId}`)
      .then((r) => r.json())
      .then(setAttendanceReport);
  }, [classId]);

  useEffect(() => {
    if (!period) return;
    setPaymentReport(null);
    fetch(`/api/payments/report?period=${period}`)
      .then((r) => r.json())
      .then(setPaymentReport);
  }, [period]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Reports</h1>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Attendance Report</h2>
          <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="max-w-xs">
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        {attendanceReport === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : attendanceReport.length === 0 ? (
          <EmptyState title="No attendance records for this class yet" />
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Student</th><th className="py-2">Present</th><th className="py-2">Absent</th><th className="py-2">Late</th><th className="py-2">%</th></tr>
            </thead>
            <tbody>
              {attendanceReport.map((r) => (
                <tr key={r.studentId} className="border-t border-slate-50">
                  <td className="py-2 font-medium text-slate-800">{r.fullName} <span className="text-xs text-slate-400">({r.studentCode})</span></td>
                  <td className="py-2 text-emerald-600">{r.present}</td>
                  <td className="py-2 text-rose-600">{r.absent}</td>
                  <td className="py-2 text-amber-600">{r.late}</td>
                  <td className="py-2"><Badge color={r.percentage >= 75 ? "green" : "red"}>{r.percentage}%</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Revenue & Payment Report</h2>
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        {paymentReport === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Stat label="Total Collected" value={`Rs ${Number(paymentReport.totalCollected).toLocaleString()}`} />
            <Stat label="Paid Students" value={String(paymentReport.paidCount)} />
            <Stat label="Unpaid Students" value={String(paymentReport.unpaidStudents)} />
            <Stat label="Partial Payments" value={String(paymentReport.partialCount)} />
            <Stat label="Pending Payments" value={String(paymentReport.pendingCount)} />
            <Stat label="Active Students" value={String(paymentReport.totalActiveStudents)} />
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-100 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}
