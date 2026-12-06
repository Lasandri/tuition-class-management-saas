"use client";

import { useEffect, useState } from "react";
import { Card, EmptyState, Spinner } from "@/components/ui";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type ClassItem = {
  id: string;
  name: string;
  subject: string | null;
  location: string | null;
  mode: string;
  dayOfWeek: number | null;
  startTime: string | null;
  endTime: string | null;
};

export default function StudentClassesPage() {
  const [classes, setClasses] = useState<ClassItem[] | null>(null);

  useEffect(() => {
    fetch("/api/student/classes").then((r) => r.json()).then(setClasses);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Classes</h1>
      {classes === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : classes.length === 0 ? (
        <EmptyState title="You are not enrolled in any classes yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {classes.map((c) => (
            <Card key={c.id}>
              <h3 className="font-semibold text-slate-900">{c.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{c.subject || "No subject"} · {c.mode}</p>
              <p className="mt-2 text-sm text-slate-600">
                {c.dayOfWeek != null ? DAYS[c.dayOfWeek] : "No fixed schedule"}
                {c.startTime ? ` · ${c.startTime.slice(0, 5)}-${c.endTime?.slice(0, 5)}` : ""}
              </p>
              {c.location && <p className="mt-1 text-sm text-slate-500">📍 {c.location}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
