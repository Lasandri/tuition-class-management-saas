"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import Link from "next/link";
import { Button, Input, Select, Textarea, Label, Card, Badge, EmptyState, Spinner, Alert } from "@/components/ui";

type ClassItem = {
  id: string;
  name: string;
  subject: string | null;
  grade: string | null;
  mode: "online" | "offline" | "hybrid";
  dayOfWeek: number | null;
  startTime: string | null;
  endTime: string | null;
  maxStudents: number | null;
  monthlyFee: string | null;
  status: "active" | "archived";
  studentCount: number;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/classes");
    const data = await res.json();
    if (res.ok) setClasses(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Classes</h1>
        <Button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Class"}</Button>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {showForm && (
        <AddClassForm
          onCreated={() => {
            setShowForm(false);
            load();
          }}
          onError={setError}
        />
      )}

      {classes === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : classes.length === 0 ? (
        <EmptyState title="No classes yet" description="Create your first class to start assigning students." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Card key={c.id}>
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-slate-900">{c.name}</h3>
                <Badge color={c.status === "active" ? "green" : "red"}>{c.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-500">{c.subject || "No subject"} {c.grade ? `· ${c.grade}` : ""}</p>
              <p className="mt-2 text-sm text-slate-600">
                {c.dayOfWeek != null ? DAYS[c.dayOfWeek] : "No schedule"} {c.startTime ? `· ${c.startTime.slice(0, 5)}-${c.endTime?.slice(0, 5)}` : ""}
              </p>
              <p className="mt-1 text-sm text-slate-600">{c.studentCount} student{c.studentCount === 1 ? "" : "s"}{c.maxStudents ? ` / ${c.maxStudents}` : ""}</p>
              <Link href={`/teacher/classes/${c.id}`} className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline">
                Manage →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AddClassForm({ onCreated, onError }: { onCreated: () => void; onError: (e: string | null) => void }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    subject: "",
    grade: "",
    location: "",
    mode: "offline",
    dayOfWeek: "",
    startTime: "",
    endTime: "",
    maxStudents: "",
    monthlyFee: "",
    description: "",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    onError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          dayOfWeek: form.dayOfWeek === "" ? null : Number(form.dayOfWeek),
          maxStudents: form.maxStudents === "" ? null : Number(form.maxStudents),
          monthlyFee: form.monthlyFee === "" ? null : Number(form.monthlyFee),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error ?? "Failed to create class");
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
        <div><Label>Class name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
        <div><Label>Grade</Label><Input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} /></div>
        <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
        <div>
          <Label>Mode</Label>
          <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            <option value="offline">Offline (in-person)</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </Select>
        </div>
        <div>
          <Label>Day of week</Label>
          <Select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
            <option value="">No fixed day</option>
            {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </Select>
        </div>
        <div><Label>Start time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
        <div><Label>End time</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
        <div><Label>Max students</Label><Input type="number" min={1} value={form.maxStudents} onChange={(e) => setForm({ ...form, maxStudents: e.target.value })} /></div>
        <div><Label>Monthly fee (LKR)</Label><Input type="number" min={0} value={form.monthlyFee} onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })} /></div>
        <div className="sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="sm:col-span-2"><Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Class"}</Button></div>
      </form>
    </Card>
  );
}
