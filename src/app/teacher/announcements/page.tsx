"use client";

import { useEffect, useState, FormEvent } from "react";
import { Button, Input, Select, Textarea, Label, Card, Badge, EmptyState, Spinner, Alert } from "@/components/ui";

type Announcement = { id: string; title: string; body: string; audience: string; createdAt: string };
type ClassItem = { id: string; name: string };

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[] | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", body: "", audience: "all_students", classId: "" });
  const [loading, setLoading] = useState(false);

  function load() {
    fetch("/api/announcements").then((r) => r.json()).then(setAnnouncements);
  }

  useEffect(() => {
    load();
    fetch("/api/classes?status=active").then((r) => r.json()).then(setClasses);
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send announcement");
        return;
      }
      setForm({ title: "", body: "", audience: "all_students", classId: "" });
      load();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Announcements</h1>

      <Card>
        <h2 className="font-semibold text-slate-900">Send a new announcement</h2>
        {error && <div className="mt-3"><Alert kind="error">{error}</Alert></div>}
        <form onSubmit={onSubmit} className="mt-4 grid gap-4">
          <div><Label>Title *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label>Message *</Label><Textarea required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div className="flex flex-wrap gap-4">
            <div>
              <Label>Audience</Label>
              <Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="min-w-[200px]">
                <option value="all_students">All students</option>
                <option value="class">A specific class</option>
              </Select>
            </div>
            {form.audience === "class" && (
              <div>
                <Label>Class</Label>
                <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} className="min-w-[200px]">
                  <option value="">Select class</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
            )}
          </div>
          <div><Button type="submit" disabled={loading}>{loading ? "Sending..." : "Send Announcement"}</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Sent Announcements</h2>
        {announcements === null ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-indigo-600" /></div>
        ) : announcements.length === 0 ? (
          <EmptyState title="No announcements sent yet" />
        ) : (
          <ul className="mt-3 space-y-3">
            {announcements.map((a) => (
              <li key={a.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-800">{a.title}</p>
                  <Badge color="indigo">{a.audience.replace("_", " ")}</Badge>
                </div>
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
