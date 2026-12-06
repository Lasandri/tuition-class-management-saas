"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { Button, Input, Select, Textarea, Label, Card, Badge, Spinner, Alert } from "@/components/ui";

type Student = {
  id: string;
  studentCode: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  school: string | null;
  grade: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  status: "active" | "inactive" | "archived";
  enrollmentDate: string;
};

export default function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [student, setStudent] = useState<Student | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Student | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [portalMsg, setPortalMsg] = useState<string | null>(null);
  const [payments, setPayments] = useState<{ id: string; period: string; amount: string; status: string; paymentDate: string }[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/students/${id}`);
    const data = await res.json();
    if (res.ok) {
      setStudent(data);
      setForm(data);
    }
    const payRes = await fetch(`/api/payments?studentId=${id}`);
    const payData = await payRes.json();
    if (payRes.ok) setPayments(payData.data);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!form) return;
    setError(null);
    const res = await fetch(`/api/students/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to save");
      return;
    }
    setStudent(data);
    setEditing(false);
  }

  async function archive() {
    if (!confirm("Archive this student? Their history will be preserved.")) return;
    await fetch(`/api/students/${id}`, { method: "DELETE" });
    load();
  }

  async function createPortalAccess() {
    setPortalMsg(null);
    const res = await fetch(`/api/students/${id}/portal-access`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to create portal access");
      return;
    }
    setPortalMsg(`Portal login created. Email: ${data.email} · Temporary password: ${data.tempPassword}`);
  }

  if (!student || !form) {
    return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/teacher/students" className="text-sm text-indigo-600 hover:underline">← Back to students</Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{student.fullName}</h1>
          <p className="text-sm text-slate-500">Student code: {student.studentCode}</p>
        </div>
        <Badge color={student.status === "active" ? "green" : student.status === "inactive" ? "yellow" : "red"}>{student.status}</Badge>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {portalMsg && <Alert kind="success">{portalMsg}</Alert>}

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Profile</h2>
          <div className="flex gap-2">
            {!editing && <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>}
            {editing && <Button onClick={save}>Save</Button>}
            <Button variant="danger" onClick={archive}>Archive</Button>
          </div>
        </div>

        {!editing ? (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <Info label="Grade" value={student.grade} />
            <Info label="School" value={student.school} />
            <Info label="Phone" value={student.phone} />
            <Info label="Email" value={student.email} />
            <Info label="Guardian" value={student.guardianName} />
            <Info label="Guardian phone" value={student.guardianPhone} />
            <Info label="Address" value={student.address} />
            <Info label="Notes" value={student.notes} />
          </dl>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label>Full name</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div><Label>Grade</Label><Input value={form.grade ?? ""} onChange={(e) => setForm({ ...form, grade: e.target.value })} /></div>
            <div><Label>School</Label><Input value={form.school ?? ""} onChange={(e) => setForm({ ...form, school: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>Email</Label><Input value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>Guardian name</Label><Input value={form.guardianName ?? ""} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></div>
            <div><Label>Guardian phone</Label><Input value={form.guardianPhone ?? ""} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Student["status"] })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
            <div className="sm:col-span-2"><Label>Address</Label><Textarea value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Student Portal Access</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create a login for this student so they can view their own attendance, payments and announcements.
          Requires an email address on file.
        </p>
        <Button className="mt-3" variant="secondary" onClick={createPortalAccess}>
          Create / Reset Portal Login
        </Button>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Payment History</h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Period</th><th className="py-2">Amount</th><th className="py-2">Status</th><th className="py-2">Date</th></tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-slate-50">
                  <td className="py-2">{p.period}</td>
                  <td className="py-2">Rs {Number(p.amount).toLocaleString()}</td>
                  <td className="py-2"><Badge color={p.status === "paid" ? "green" : "yellow"}>{p.status}</Badge></td>
                  <td className="py-2">{p.paymentDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{value || "-"}</dd>
    </div>
  );
}
