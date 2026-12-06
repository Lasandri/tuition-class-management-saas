"use client";

import { useEffect, useState } from "react";
import { Card, Badge, EmptyState, Spinner } from "@/components/ui";

type Payment = { id: string; period: string; amount: string; status: string; paymentDate: string; method: string };

export default function StudentPaymentsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null);

  useEffect(() => {
    fetch("/api/student/payments").then((r) => r.json()).then(setPayments);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Payments</h1>
      <Card>
        {payments === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : payments.length === 0 ? (
          <EmptyState title="No payment records yet" />
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-2">Period</th><th className="py-2">Amount</th><th className="py-2">Method</th><th className="py-2">Status</th><th className="py-2">Date</th></tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-slate-50">
                  <td className="py-2">{p.period}</td>
                  <td className="py-2">Rs {Number(p.amount).toLocaleString()}</td>
                  <td className="py-2 capitalize">{p.method.replace("_", " ")}</td>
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
