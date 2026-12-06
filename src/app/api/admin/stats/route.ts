import { db } from "@/db";
import { users, students, subscriptions, subscriptionPlans, subscriptionPayments } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireRole, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;

  const [teacherCount, studentUserCount, studentRecordCount, activeSubCount, planBreakdown, pendingPayments, revenue] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "teacher")),
      db.select({ count: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "student")),
      db.select({ count: sql<number>`count(*)::int` }).from(students),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(subscriptions)
        .where(sql`${subscriptions.status} in ('active','trialing')`),
      db
        .select({ planName: subscriptionPlans.name, count: sql<number>`count(*)::int` })
        .from(subscriptions)
        .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
        .groupBy(subscriptionPlans.name),
      db.select({ count: sql<number>`count(*)::int` }).from(subscriptionPayments).where(eq(subscriptionPayments.status, "pending")),
      db
        .select({ total: sql<string>`coalesce(sum(${subscriptionPayments.amount}) filter (where ${subscriptionPayments.status} = 'verified'), 0)` })
        .from(subscriptionPayments),
    ]);

  return jsonOk({
    totalTeachers: teacherCount[0]?.count ?? 0,
    totalStudentUsers: studentUserCount[0]?.count ?? 0,
    totalStudentRecords: studentRecordCount[0]?.count ?? 0,
    activeSubscriptions: activeSubCount[0]?.count ?? 0,
    planBreakdown,
    pendingSubscriptionPayments: pendingPayments[0]?.count ?? 0,
    totalRevenueLkr: revenue[0]?.total ?? "0",
  });
}
