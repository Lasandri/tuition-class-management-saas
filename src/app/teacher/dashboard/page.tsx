"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, Badge, Spinner } from "@/components/ui";

type DashboardData = {
  totalStudents: number;
  totalClasses: number;
  todaysClasses: { id: string; name: string; startTime: string | null; endTime: string | null }[];
  todaysAttendance: { present: number; absent: number; late: number };
  monthlyIncome: string;
  subscription: {
    planName: string;
    status: string;
    currentPeriodEnd: string;
    maxStudents: number;
    maxClasses: number;
  } | null;
};

export default function TeacherDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch("/api/teacher/dashboard")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-6 w-6 text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-sm text-slate-500">Total Students</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data.totalStudents}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Active Classes</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data.totalClasses}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Today&apos;s Attendance</p>
          <p className="mt-1 text-sm text-slate-700">
            <span className="font-semibold text-emerald-600">{data.todaysAttendance.present} present</span> ·{" "}
            <span className="font-semibold text-rose-600">{data.todaysAttendance.absent} absent</span>
          </p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">This Month&apos;s Income</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">Rs {Number(data.monthlyIncome).toLocaleString()}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-slate-900">Today&apos;s Classes</h2>
          {data.todaysClasses.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No classes scheduled for today.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.todaysClasses.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                  <span className="text-sm font-medium text-slate-800">{c.name}</span>
                  <span className="text-xs text-slate-500">
                    {c.startTime ?? "--"} - {c.endTime ?? "--"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex gap-3">
            <Link href="/teacher/attendance" className="text-sm font-medium text-indigo-600 hover:underline">
              Mark attendance →
            </Link>
            <Link href="/teacher/classes" className="text-sm font-medium text-indigo-600 hover:underline">
              Manage classes →
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900">Subscription</h2>
          {data.subscription ? (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-slate-900">{data.subscription.planName}</span>
                <Badge color={data.subscription.status === "active" ? "green" : "yellow"}>{data.subscription.status}</Badge>
              </div>
              <p className="text-xs text-slate-500">
                Up to {data.subscription.maxStudents} students, {data.subscription.maxClasses} classes.
              </p>
              <p className="text-xs text-slate-500">
                Renews/expires: {new Date(data.subscription.currentPeriodEnd).toLocaleDateString()}
              </p>
              <Link href="/teacher/subscription" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
                Manage plan →
              </Link>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No subscription found.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
