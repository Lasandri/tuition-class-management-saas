"use client";

import { useEffect, useState } from "react";
import { Card, Badge, Spinner, EmptyState } from "@/components/ui";

type DashboardData = {
  studentName: string;
  studentCode: string;
  enrolledClasses: { id: string; name: string }[];
  todaysClasses: { id: string; name: string; startTime: string | null; endTime: string | null }[];
  attendancePercentage: number | null;
  currentMonthPayments: { id: string; status: string; amount: string }[];
};

export default function StudentDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/student/dashboard")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          setError(d.error);
          return;
        }
        setData(d);
      });
  }, []);

  if (error) return <EmptyState title="Unable to load dashboard" description={error} />;
  if (!data) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {data.studentName}</h1>
        <p className="text-sm text-slate-500">Student code: {data.studentCode}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500">Enrolled Classes</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data.enrolledClasses.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Attendance Rate</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data.attendancePercentage ?? "-"}{data.attendancePercentage != null && "%"}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">This Month&apos;s Payment</p>
          {data.currentMonthPayments.length === 0 ? (
            <Badge color="yellow">No record</Badge>
          ) : (
            <Badge color={data.currentMonthPayments[0].status === "paid" ? "green" : "yellow"}>{data.currentMonthPayments[0].status}</Badge>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold text-slate-900">Today&apos;s Classes</h2>
        {data.todaysClasses.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No classes today.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.todaysClasses.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                <span className="text-sm font-medium text-slate-800">{c.name}</span>
                <span className="text-xs text-slate-500">{c.startTime ?? "--"} - {c.endTime ?? "--"}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
