import { NextRequest } from "next/server";
import { db } from "@/db";
import { payments, students } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const period = url.searchParams.get("period");
  if (!period) return jsonError("period (YYYY-MM) is required", 400);

  const [summary] = await db
    .select({
      totalCollected: sql<string>`coalesce(sum(${payments.amount}) filter (where ${payments.status} = 'paid'), 0)`,
      paidCount: sql<number>`count(*) filter (where ${payments.status} = 'paid')::int`,
      partialCount: sql<number>`count(*) filter (where ${payments.status} = 'partial')::int`,
      pendingCount: sql<number>`count(*) filter (where ${payments.status} = 'pending')::int`,
    })
    .from(payments)
    .where(and(eq(payments.teacherId, auth.user.id), eq(payments.period, period)));

  const totalStudents = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(students)
    .where(and(eq(students.teacherId, auth.user.id), eq(students.status, "active")));

  const paidStudentIds = await db
    .select({ studentId: payments.studentId })
    .from(payments)
    .where(and(eq(payments.teacherId, auth.user.id), eq(payments.period, period), eq(payments.status, "paid")));

  const paidSet = new Set(paidStudentIds.map((p) => p.studentId));
  const unpaidCount = Math.max(0, (totalStudents[0]?.count ?? 0) - paidSet.size);

  return jsonOk({
    period,
    totalCollected: summary?.totalCollected ?? "0",
    paidCount: summary?.paidCount ?? 0,
    partialCount: summary?.partialCount ?? 0,
    pendingCount: summary?.pendingCount ?? 0,
    unpaidStudents: unpaidCount,
    totalActiveStudents: totalStudents[0]?.count ?? 0,
  });
}
