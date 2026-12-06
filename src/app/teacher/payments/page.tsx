"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { Button, Input, Select, Label, Card, Badge, EmptyState, Spinner, Alert } from "@/components/ui";

type Payment = {
  id: string;
  studentName: string;
  studentCode: string;
  amount: string;
  period: string;
  paymentDate: string;
  method: string;
  status: "paid" | "partial" | "pending";
  reference: string | null;
};

type Student = { id: string; fullName: string; studentCode: string };

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [periodFilter, setPeriodFilter] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ pageSize: "50" });
    if (periodFilter) params.set("period", periodFilter);
    const res = await fetch(`/api/payments?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setPayments(data.data);
  }, [periodFilter]);

  useEffect(() => {
    load();
    fetch("/api/students?pageSize=100&status=active")
      .then((r) => r.json())
      .then((data) => setStudents(data.data));
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
        <Button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Record Payment"}</Button>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {showForm && (
        <AddPaymentForm
          students={students}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
          onError={setError}
        />
      )}

      <Card>
        <Label>Filter by period (YYYY-MM)</Label>
        <Input placeholder="2025-06" value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className="max-w-[160px]" />
      </Card>

      {payments === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : payments.length === 0 ? (
        <EmptyState title="No payments recorded yet" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{p.studentName} <span className="text-xs text-slate-400">({p.studentCode})</span></td>
                  <td className="px-4 py-3">{p.period}</td>
                  <td className="px-4 py-3">Rs {Number(p.amount).toLocaleString()}</td>
                  <td className="px-4 py-3 capitalize">{p.method.replace("_", " ")}</td>
                  <td className="px-4 py-3"><Badge color={p.status === "paid" ? "green" : p.status === "partial" ? "yellow" : "red"}>{p.status}</Badge></td>
                  <td className="px-4 py-3">{p.paymentDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function AddPaymentForm({ students, onCreated, onError }: { students: Student[]; onCreated: () => void; onError: (e: string | null) => void }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    amount: "",
    period: new Date().toISOString().slice(0, 7),
    method: "cash",
    status: "paid",
    reference: "",
    notes: "",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    onError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error ?? "Failed to record payment");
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
          <Label>Student *</Label>
          <Select required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.studentCode})</option>)}
          </Select>
        </div>
        <div><Label>Amount (LKR) *</Label><Input type="number" required min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
        <div><Label>Period (YYYY-MM) *</Label><Input required value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} /></div>
        <div>
          <Label>Method</Label>
          <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="card">Card</option>
            <option value="online">Online</option>
            <option value="other">Other</option>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
          </Select>
        </div>
        <div><Label>Reference</Label><Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></div>
        <div className="sm:col-span-2"><Button type="submit" disabled={loading}>{loading ? "Saving..." : "Record Payment"}</Button></div>
      </form>
    </Card>
  );
}
