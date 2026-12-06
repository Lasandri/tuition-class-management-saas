import { NextRequest } from "next/server";
import { db } from "@/db";
import { students } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { studentSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

async function getOwnedStudent(teacherId: string, studentId: string) {
  const [row] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.teacherId, teacherId)))
    .limit(1);
  return row;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const student = await getOwnedStudent(auth.user.id, id);
  if (!student) return jsonError("Student not found", 404);
  return jsonOk(student);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const student = await getOwnedStudent(auth.user.id, id);
  if (!student) return jsonError("Student not found", 404);

  const parsed = await parseBody(req, studentSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  await db
    .update(students)
    .set({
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
      status: d.status || student.status,
      updatedAt: new Date(),
    })
    .where(eq(students.id, id));

  await logAudit({ actorUserId: auth.user.id, action: "student.update", entityType: "student", entityId: id });

  const [updated] = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return jsonOk(updated);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const student = await getOwnedStudent(auth.user.id, id);
  if (!student) return jsonError("Student not found", 404);

  // Soft archive rather than hard delete, to preserve attendance/payment history integrity.
  await db.update(students).set({ status: "archived", updatedAt: new Date() }).where(eq(students.id, id));
  await logAudit({ actorUserId: auth.user.id, action: "student.archive", entityType: "student", entityId: id });

  return jsonOk({ success: true });
}
