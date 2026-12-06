"use client";

import { useEffect, useState } from "react";
import { Card, EmptyState, Spinner } from "@/components/ui";

type Announcement = { id: string; title: string; body: string; createdAt: string };

export default function StudentAnnouncementsPage() {
  const [items, setItems] = useState<Announcement[] | null>(null);

  useEffect(() => {
    fetch("/api/announcements").then((r) => r.json()).then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Announcements</h1>
      <Card>
        {items === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : items.length === 0 ? (
          <EmptyState title="No announcements yet" />
        ) : (
          <ul className="space-y-3">
            {items.map((a) => (
              <li key={a.id} className="rounded-lg border border-slate-100 p-3">
                <p className="font-medium text-slate-800">{a.title}</p>
                <p className="mt-1 text-sm text-slate-600">{a.body}</p>
                <p className="mt-1 text-xs text-slate-400">{new Date(a.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
