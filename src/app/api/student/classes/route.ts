import { db } from "@/db";
import { classStudents, classes, students } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  const rows = await db
    .select({ cls: classes })
    .from(classStudents)
    .innerJoin(classes, eq(classStudents.classId, classes.id))
    .where(and(eq(classStudents.studentId, student.id), isNull(classStudents.removedAt)));

  return jsonOk(rows.map((r) => r.cls));
}
