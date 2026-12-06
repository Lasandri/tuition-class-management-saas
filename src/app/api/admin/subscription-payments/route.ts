import { NextRequest } from "next/server";
import { db } from "@/db";
import { subscriptionPayments, subscriptionPlans, users } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { requireRole, jsonOk } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");

  const conditions = [];
  if (status && ["pending", "verified", "rejected"].includes(status)) {
    conditions.push(eq(subscriptionPayments.status, status as "pending" | "verified" | "rejected"));
  }

  const rows = await db
    .select({ payment: subscriptionPayments, plan: subscriptionPlans, teacher: users })
    .from(subscriptionPayments)
    .innerJoin(subscriptionPlans, eq(subscriptionPayments.planId, subscriptionPlans.id))
    .innerJoin(users, eq(subscriptionPayments.teacherId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(subscriptionPayments.createdAt))
    .limit(100);

  return jsonOk(
    rows.map((r) => ({
      ...r.payment,
      planName: r.plan.name,
      teacherName: r.teacher.fullName,
      teacherEmail: r.teacher.email,
    })),
  );
}
