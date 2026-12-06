"use client";

import { useEffect, useState } from "react";
import { Card, EmptyState, Spinner } from "@/components/ui";

type LogRow = {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: string;
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<LogRow[] | null>(null);

  useEffect(() => {
    fetch("/api/admin/audit-logs?pageSize=100").then((r) => r.json()).then(setLogs);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
      <Card className="overflow-x-auto p-0">
        {logs === null ? (
          <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
        ) : logs.length === 0 ? (
          <EmptyState title="No audit logs yet" />
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-slate-50">
                  <td className="px-4 py-3 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-slate-700">{l.actorName ?? "System"} {l.actorEmail && <span className="text-xs text-slate-400">({l.actorEmail})</span>}</td>
                  <td className="px-4 py-3 font-mono text-xs text-indigo-700">{l.action}</td>
                  <td className="px-4 py-3 text-slate-500">{l.entityType ? `${l.entityType}:${l.entityId}` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
