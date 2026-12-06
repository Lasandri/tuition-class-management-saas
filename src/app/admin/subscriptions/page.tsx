"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, Badge, Button, EmptyState, Spinner, Select } from "@/components/ui";

type PaymentRow = {
  id: string;
  teacherName: string;
  teacherEmail: string;
  planName: string;
  billingCycle: string;
  amount: string;
  referenceNote: string | null;
  status: "pending" | "verified" | "rejected";
  createdAt: string;
};

export default function AdminSubscriptionsPage() {
  const [rows, setRows] = useState<PaymentRow[] | null>(null);
  const [status, setStatus] = useState("pending");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    const res = await fetch(`/api/admin/subscription-payments?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setRows(data);
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function verify(id: string, approve: boolean) {
    if (!confirm(approve ? "Approve this payment and activate the subscription?" : "Reject this payment?")) return;
    await fetch(`/api/admin/subscription-payments/${id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Subscription Payments</h1>

      <Card>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-[180px]">
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </Select>
      </Card>

      {rows === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : rows.length === 0 ? (
        <EmptyState title="No payment requests" />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-800">{r.teacherName} <span className="text-xs text-slate-400">({r.teacherEmail})</span></p>
                  <p className="text-sm text-slate-600">{r.planName} · {r.billingCycle} · Rs {Number(r.amount).toLocaleString()}</p>
                  {r.referenceNote && <p className="text-xs text-slate-500">Note: {r.referenceNote}</p>}
                  <p className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={r.status === "verified" ? "green" : r.status === "rejected" ? "red" : "yellow"}>{r.status}</Badge>
                  {r.status === "pending" && (
                    <>
                      <Button onClick={() => verify(r.id, true)}>Approve</Button>
                      <Button variant="danger" onClick={() => verify(r.id, false)}>Reject</Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
