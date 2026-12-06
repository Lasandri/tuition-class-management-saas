"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import Link from "next/link";
import { Button, Input, Select, Label, Card, Badge, EmptyState, Spinner, Alert } from "@/components/ui";

type Student = {
  id: string;
  studentCode: string;
  fullName: string;
  grade: string | null;
  school: string | null;
  phone: string | null;
  status: "active" | "inactive" | "archived";
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const res = await fetch(`/api/students?${params.toString()}`);
    const data = await res.json();
    if (res.ok) {
      setStudents(data.data);
      setTotal(data.pagination.total);
    }
  }, [search, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Students</h1>
        <div className="flex gap-2">
          <a href="/api/students/export" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Export CSV
          </a>
          <Button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Student"}</Button>
        </div>
      </div>

      {showForm && (
        <AddStudentForm
          onCreated={() => {
            setShowForm(false);
            load();
          }}
          onError={setError}
        />
      )}
      {error && <Alert kind="error">{error}</Alert>}

      <Card>
        <div className="flex flex-wrap gap-3">
          <Input placeholder="Search by name, code, or phone" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} className="max-w-xs" />
          <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="max-w-[160px]">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </Select>
        </div>
      </Card>

      {students === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : students.length === 0 ? (
        <EmptyState title="No students yet" description="Add your first student to get started." />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.studentCode}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{s.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{s.grade ?? "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{s.phone ?? "-"}</td>
                  <td className="px-4 py-3">
                    <Badge color={s.status === "active" ? "green" : s.status === "inactive" ? "yellow" : "red"}>{s.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/teacher/students/${s.id}`} className="text-sm font-medium text-indigo-600 hover:underline">
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-500">
            <span>{total} total students</span>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <Button variant="secondary" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function AddStudentForm({ onCreated, onError }: { onCreated: () => void; onError: (e: string | null) => void }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    grade: "",
    school: "",
    phone: "",
    email: "",
    guardianName: "",
    guardianPhone: "",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    onError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error ?? "Failed to add student");
        return;
      }
      onCreated();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Full name *</Label>
          <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </div>
        <div>
          <Label>Grade</Label>
          <Input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="e.g. Grade 10" />
        </div>
        <div>
          <Label>School</Label>
          <Input value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <Label>Email (needed for portal access)</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <Label>Guardian name</Label>
          <Input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
        </div>
        <div>
          <Label>Guardian phone</Label>
          <Input value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Student"}</Button>
        </div>
      </form>
    </Card>
  );
}
