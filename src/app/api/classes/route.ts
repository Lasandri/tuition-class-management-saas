import { NextRequest } from "next/server";
import { db } from "@/db";
import { classes, classStudents, subscriptions, subscriptionPlans } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { classSchema } from "@/lib/validation";
import { newId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");

  const conditions = [eq(classes.teacherId, auth.user.id)];
  if (status && ["active", "archived"].includes(status)) {
    conditions.push(eq(classes.status, status as "active" | "archived"));
  }

  const rows = await db
    .select({
      cls: classes,
      studentCount: sql<number>`count(${classStudents.id}) filter (where ${classStudents.removedAt} is null)::int`,
    })
    .from(classes)
    .leftJoin(classStudents, eq(classStudents.classId, classes.id))
    .where(and(...conditions))
    .groupBy(classes.id)
    .orderBy(desc(classes.createdAt));

  return jsonOk(rows.map((r) => ({ ...r.cls, studentCount: r.studentCount })));
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, classSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  const [sub] = await db
    .select({ plan: subscriptionPlans })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(eq(subscriptions.teacherId, auth.user.id))
    .limit(1);

  if (sub) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(classes)
      .where(and(eq(classes.teacherId, auth.user.id), eq(classes.status, "active")));
    if (count >= sub.plan.maxClasses) {
      return jsonError(
        `Your ${sub.plan.name} plan allows up to ${sub.plan.maxClasses} active classes. Please upgrade to add more.`,
        403,
      );
    }
  }

  const id = newId("cls");
  await db.insert(classes).values({
    id,
    teacherId: auth.user.id,
    name: d.name,
    subject: d.subject || null,
    grade: d.grade || null,
    description: d.description || null,
    location: d.location || null,
    mode: d.mode || "offline",
    dayOfWeek: d.dayOfWeek ?? null,
    startTime: d.startTime || null,
    endTime: d.endTime || null,
    maxStudents: d.maxStudents ?? null,
    monthlyFee: d.monthlyFee != null ? String(d.monthlyFee) : null,
    status: d.status || "active",
  });

  await logAudit({ actorUserId: auth.user.id, action: "class.create", entityType: "class", entityId: id });

  const [created] = await db.select().from(classes).where(eq(classes.id, id)).limit(1);
  return jsonOk(created, 201);
}
