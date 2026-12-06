import { db } from "@/db";
import { attendance, classes, students, payments, subscriptions, subscriptionPlans } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { requireRole, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const today = new Date();
  const dayOfWeek = today.getDay();
  const todayStr = today.toISOString().slice(0, 10);
  const currentPeriod = todayStr.slice(0, 7);

  const [studentCount, classCount, todaysClasses, todaysAttendance, monthlyIncome, sub] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(students)
      .where(and(eq(students.teacherId, auth.user.id), eq(students.status, "active"))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(classes)
      .where(and(eq(classes.teacherId, auth.user.id), eq(classes.status, "active"))),
    db
      .select()
      .from(classes)
      .where(and(eq(classes.teacherId, auth.user.id), eq(classes.status, "active"), eq(classes.dayOfWeek, dayOfWeek))),
    db
      .select({
        present: sql<number>`count(*) filter (where ${attendance.status} = 'present')::int`,
        absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')::int`,
        late: sql<number>`count(*) filter (where ${attendance.status} = 'late')::int`,
      })
      .from(attendance)
      .where(and(eq(attendance.teacherId, auth.user.id), eq(attendance.date, todayStr))),
    db
      .select({ total: sql<string>`coalesce(sum(${payments.amount}) filter (where ${payments.status} = 'paid'), 0)` })
      .from(payments)
      .where(and(eq(payments.teacherId, auth.user.id), eq(payments.period, currentPeriod))),
    db
      .select({ sub: subscriptions, plan: subscriptionPlans })
      .from(subscriptions)
      .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
      .where(eq(subscriptions.teacherId, auth.user.id))
      .limit(1),
  ]);

  return jsonOk({
    totalStudents: studentCount[0]?.count ?? 0,
    totalClasses: classCount[0]?.count ?? 0,
    todaysClasses,
    todaysAttendance: todaysAttendance[0] ?? { present: 0, absent: 0, late: 0 },
    monthlyIncome: monthlyIncome[0]?.total ?? "0",
    subscription: sub[0]
      ? {
          planName: sub[0].plan.name,
          status: sub[0].sub.status,
          currentPeriodEnd: sub[0].sub.currentPeriodEnd,
          maxStudents: sub[0].plan.maxStudents,
          maxClasses: sub[0].plan.maxClasses,
        }
      : null,
  });
}
