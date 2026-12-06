import { NextRequest } from "next/server";
import { db } from "@/db";
import { classes, classStudents, students } from "@/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { newId } from "@/lib/ids";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, id), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  const rows = await db
    .select({ enrollment: classStudents, student: students })
    .from(classStudents)
    .innerJoin(students, eq(classStudents.studentId, students.id))
    .where(and(eq(classStudents.classId, id), isNull(classStudents.removedAt)));

  return jsonOk(rows.map((r) => ({ ...r.student, enrolledAt: r.enrollment.enrolledAt })));
}

const enrollSchema = z.object({ studentId: z.string().min(1) });

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, id), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  const parsed = await parseBody(req, enrollSchema);
  if (!parsed.ok) return parsed.response;

  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, parsed.data.studentId), eq(students.teacherId, auth.user.id)))
    .limit(1);
  if (!student) return jsonError("Student not found", 404);

  if (cls.maxStudents) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(classStudents)
      .where(and(eq(classStudents.classId, id), isNull(classStudents.removedAt)));
    if (count >= cls.maxStudents) {
      return jsonError(`This class is full (max ${cls.maxStudents} students)`, 409);
    }
  }

  const existing = await db
    .select()
    .from(classStudents)
    .where(and(eq(classStudents.classId, id), eq(classStudents.studentId, student.id)))
    .limit(1);

  if (existing.length > 0) {
    if (!existing[0].removedAt) {
      return jsonError("Student is already enrolled in this class", 409);
    }
    await db
      .update(classStudents)
      .set({ removedAt: null, enrolledAt: new Date() })
      .where(eq(classStudents.id, existing[0].id));
  } else {
    await db.insert(classStudents).values({ id: newId("cst"), classId: id, studentId: student.id });
  }

  await logAudit({
    actorUserId: auth.user.id,
    action: "class.enroll_student",
    entityType: "class",
    entityId: id,
    metadata: { studentId: student.id },
  });

  return jsonOk({ success: true }, 201);
}
