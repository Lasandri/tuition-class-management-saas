"use client";

import { useEffect, useState, useCallback } from "react";
import { Button, Select, Card, Badge, Spinner, Alert, EmptyState } from "@/components/ui";

type ClassItem = { id: string; name: string };
type AttendanceStatus = "present" | "absent" | "late" | "excused";
type Row = { student: { id: string; fullName: string; studentCode: string }; attendance: { status: AttendanceStatus } | null };

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; color: "green" | "red" | "yellow" | "slate" }[] = [
  { value: "present", label: "Present", color: "green" },
  { value: "absent", label: "Absent", color: "red" },
  { value: "late", label: "Late", color: "yellow" },
  { value: "excused", label: "Excused", color: "slate" },
];

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<Row[] | null>(null);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/classes?status=active")
      .then((r) => r.json())
      .then((data) => {
        setClasses(data);
        if (data.length > 0) setClassId(data[0].id);
      });
  }, []);

  const loadRoster = useCallback(async () => {
    if (!classId || !date) return;
    setRows(null);
    const res = await fetch(`/api/attendance?classId=${classId}&date=${date}`);
    const data = await res.json();
    if (res.ok) {
      setRows(data);
      const initial: Record<string, AttendanceStatus> = {};
      for (const r of data as Row[]) {
        initial[r.student.id] = r.attendance?.status ?? "present";
      }
      setMarks(initial);
    }
  }, [classId, date]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const records = Object.entries(marks).map(([studentId, status]) => ({ studentId, status }));
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId, date, records }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save attendance");
        return;
      }
      setMessage(`Attendance saved for ${data.count} student(s).`);
      loadRoster();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Attendance</h1>

      <Card>
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Class</label>
            <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="min-w-[200px]">
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </Card>

      {error && <Alert kind="error">{error}</Alert>}
      {message && <Alert kind="success">{message}</Alert>}

      {rows === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : rows.length === 0 ? (
        <EmptyState title="No students enrolled in this class" description="Enroll students first from the Classes page." />
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Student</th><th className="py-2">Attendance</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student.id} className="border-t border-slate-50">
                  <td className="py-3 font-medium text-slate-800">{r.student.fullName} <span className="text-xs text-slate-400">({r.student.studentCode})</span></td>
                  <td className="py-3">
                    <div className="flex gap-1">
                      {STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setMarks((m) => ({ ...m, [r.student.id]: opt.value }))}
                          className={marks[r.student.id] === opt.value ? "" : "opacity-40"}
                        >
                          <Badge color={opt.color}>{opt.label}</Badge>
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4">
            <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save Attendance"}</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
