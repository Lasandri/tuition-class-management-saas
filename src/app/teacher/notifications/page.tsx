"use client";

import { useEffect, useState } from "react";
import { Card, EmptyState, Spinner, Button } from "@/components/ui";

type Notification = { id: string; type: string; title: string; body: string; readAt: string | null; createdAt: string };

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[] | null>(null);

  function load() {
    fetch("/api/notifications").then((r) => r.json()).then((data) => setItems(data.data));
  }

  useEffect(() => {
    load();
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <Button variant="secondary" onClick={markAllRead}>Mark all as read</Button>
      </div>
      <Card>
        {items === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : items.length === 0 ? (
          <EmptyState title="No notifications yet" />
        ) : (
          <ul className="space-y-2">
            {items.map((n) => (
              <li key={n.id} className={`rounded-lg border p-3 ${n.readAt ? "border-slate-100" : "border-indigo-200 bg-indigo-50/40"}`}>
                <p className="font-medium text-slate-800">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>
                <p className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
