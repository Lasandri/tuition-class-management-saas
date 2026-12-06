"use client";

import { useEffect, useState } from "react";
import { Card, Spinner } from "@/components/ui";

type Stats = {
  totalTeachers: number;
  totalStudentUsers: number;
  totalStudentRecords: number;
  activeSubscriptions: number;
  planBreakdown: { planName: string; count: number }[];
  pendingSubscriptionPayments: number;
  totalRevenueLkr: string;
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats").then((r) => r.json()).then(setStats);
  }, []);

  if (!stats) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Total Teachers</p><p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalTeachers}</p></Card>
        <Card><p className="text-sm text-slate-500">Total Students (accounts)</p><p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalStudentUsers}</p></Card>
        <Card><p className="text-sm text-slate-500">Total Student Records</p><p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalStudentRecords}</p></Card>
        <Card><p className="text-sm text-slate-500">Active Subscriptions</p><p className="mt-1 text-2xl font-bold text-slate-900">{stats.activeSubscriptions}</p></Card>
        <Card><p className="text-sm text-slate-500">Pending Payment Verifications</p><p className="mt-1 text-2xl font-bold text-amber-600">{stats.pendingSubscriptionPayments}</p></Card>
        <Card><p className="text-sm text-slate-500">Total Verified Revenue</p><p className="mt-1 text-2xl font-bold text-slate-900">Rs {Number(stats.totalRevenueLkr).toLocaleString()}</p></Card>
      </div>

      <Card>
        <h2 className="font-semibold text-slate-900">Plan Breakdown</h2>
        <ul className="mt-3 space-y-2">
          {stats.planBreakdown.map((p) => (
            <li key={p.planName} className="flex justify-between text-sm text-slate-700">
              <span>{p.planName}</span>
              <span className="font-semibold">{p.count}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
