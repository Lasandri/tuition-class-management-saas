import { NextRequest } from "next/server";
import { db } from "@/db";
import { students, subscriptions, subscriptionPlans } from "@/db/schema";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { requireRole } from "@/lib/api-helpers";
import { jsonError, jsonOk, parseBody, parsePagination } from "@/lib/api-helpers";
import { studentSchema } from "@/lib/validation";
import { newId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();
  const status = url.searchParams.get("status");
  const grade = url.searchParams.get("grade");
  const { page, pageSize, offset } = parsePagination(req);

  const conditions = [eq(students.teacherId, auth.user.id)];
  if (search) {
    conditions.push(
      or(
        ilike(students.fullName, `%${search}%`),
        ilike(students.studentCode, `%${search}%`),
        ilike(students.phone, `%${search}%`),
      )!,
    );
  }
  if (status && ["active", "inactive", "archived"].includes(status)) {
    conditions.push(eq(students.status, status as "active" | "inactive" | "archived"));
  }
  if (grade) {
    conditions.push(eq(students.grade, grade));
  }

  const where = and(...conditions);

  const [rows, countRows] = await Promise.all([
    db.select().from(students).where(where).orderBy(desc(students.createdAt)).limit(pageSize).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(students).where(where),
  ]);

  return jsonOk({
    data: rows,
    pagination: { page, pageSize, total: countRows[0]?.count ?? 0 },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, studentSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  // Enforce subscription plan student limits on the backend (never trust the frontend).
  const [sub] = await db
    .select({ plan: subscriptionPlans, sub: subscriptions })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(eq(subscriptions.teacherId, auth.user.id))
    .limit(1);

  if (sub) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(students)
      .where(and(eq(students.teacherId, auth.user.id), sql`${students.status} != 'archived'`));
    if (count >= sub.plan.maxStudents) {
      return jsonError(
        `Your ${sub.plan.name} plan allows up to ${sub.plan.maxStudents} students. Please upgrade to add more.`,
        403,
      );
    }
  }

  const [{ count: nextSeq }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(students)
    .where(eq(students.teacherId, auth.user.id));
  const studentCode = `STU${String(nextSeq + 1).padStart(4, "0")}`;

  const id = newId("stu");
  await db.insert(students).values({
    id,
    teacherId: auth.user.id,
    studentCode,
    fullName: d.fullName,
    dateOfBirth: d.dateOfBirth || null,
    gender: d.gender || "unspecified",
    school: d.school || null,
    grade: d.grade || null,
    guardianName: d.guardianName || null,
    guardianPhone: d.guardianPhone || null,
    phone: d.phone || null,
    email: d.email || null,
    address: d.address || null,
    notes: d.notes || null,
    status: d.status || "active",
  });

  await logAudit({ actorUserId: auth.user.id, action: "student.create", entityType: "student", entityId: id });

  const [created] = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return jsonOk(created, 201);
}
