import { NextRequest } from "next/server";
import { db } from "@/db";
import { classes, classStudents } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";
import { logAudit } from "@/lib/audit";

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string; studentId: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id, studentId } = await ctx.params;

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, id), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  await db
    .update(classStudents)
    .set({ removedAt: new Date() })
    .where(and(eq(classStudents.classId, id), eq(classStudents.studentId, studentId)));

  await logAudit({
    actorUserId: auth.user.id,
    action: "class.unenroll_student",
    entityType: "class",
    entityId: id,
    metadata: { studentId },
  });

  return jsonOk({ success: true });
}
