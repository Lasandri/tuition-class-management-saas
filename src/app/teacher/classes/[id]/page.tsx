"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { Button, Select, Card, Badge, Spinner, Alert, EmptyState } from "@/components/ui";

type ClassItem = {
  id: string;
  name: string;
  subject: string | null;
  grade: string | null;
  status: "active" | "archived";
  maxStudents: number | null;
};

type Student = { id: string; studentCode: string; fullName: string; status: string };

export default function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [cls, setCls] = useState<ClassItem | null>(null);
  const [enrolled, setEnrolled] = useState<Student[] | null>(null);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [clsRes, enrolledRes, studentsRes] = await Promise.all([
      fetch(`/api/classes/${id}`),
      fetch(`/api/classes/${id}/students`),
      fetch(`/api/students?pageSize=100&status=active`),
    ]);
    const clsData = await clsRes.json();
    const enrolledData = await enrolledRes.json();
    const studentsData = await studentsRes.json();
    if (clsRes.ok) setCls(clsData);
    if (enrolledRes.ok) setEnrolled(enrolledData);
    if (studentsRes.ok) setAllStudents(studentsData.data);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function enroll() {
    if (!selectedStudent) return;
    setError(null);
    const res = await fetch(`/api/classes/${id}/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: selectedStudent }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to enroll student");
      return;
    }
    setSelectedStudent("");
    load();
  }

  async function unenroll(studentId: string) {
    if (!confirm("Remove this student from the class?")) return;
    await fetch(`/api/classes/${id}/students/${studentId}`, { method: "DELETE" });
    load();
  }

  async function archiveClass() {
    if (!confirm("Archive this class?")) return;
    await fetch(`/api/classes/${id}`, { method: "DELETE" });
    load();
  }

  if (!cls || enrolled === null) {
    return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }

  const enrolledIds = new Set(enrolled.map((s) => s.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/teacher/classes" className="text-sm text-indigo-600 hover:underline">← Back to classes</Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{cls.name}</h1>
          <p className="text-sm text-slate-500">{cls.subject || "No subject"} {cls.grade ? `· ${cls.grade}` : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge color={cls.status === "active" ? "green" : "red"}>{cls.status}</Badge>
          <Button variant="danger" onClick={archiveClass}>Archive</Button>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      <Card>
        <h2 className="font-semibold text-slate-900">Enroll a student</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <Select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)} className="max-w-xs">
            <option value="">Select a student</option>
            {availableStudents.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName} ({s.studentCode})</option>
            ))}
          </Select>
          <Button onClick={enroll} disabled={!selectedStudent}>Enroll</Button>
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Enrolled Students ({enrolled.length}{cls.maxStudents ? `/${cls.maxStudents}` : ""})</h2>
        {enrolled.length === 0 ? (
          <EmptyState title="No students enrolled" description="Enroll students using the form above." />
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Code</th><th className="py-2">Name</th><th className="py-2"></th></tr>
            </thead>
            <tbody>
              {enrolled.map((s) => (
                <tr key={s.id} className="border-t border-slate-50">
                  <td className="py-2 font-mono text-xs text-slate-500">{s.studentCode}</td>
                  <td className="py-2 font-medium text-slate-800">{s.fullName}</td>
                  <td className="py-2 text-right">
                    <button onClick={() => unenroll(s.id)} className="text-sm font-medium text-rose-600 hover:underline">Remove</button>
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
