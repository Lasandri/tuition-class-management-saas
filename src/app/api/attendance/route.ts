import { NextRequest } from "next/server";
import { db } from "@/db";
import { attendance, classes, classStudents, students } from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { attendanceMarkSchema } from "@/lib/validation";
import { newId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";
import { notifyUsers } from "@/lib/notify";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const date = url.searchParams.get("date");
  if (!classId || !date) return jsonError("classId and date query params are required", 400);

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  const roster = await db
    .select({ student: students })
    .from(classStudents)
    .innerJoin(students, eq(classStudents.studentId, students.id))
    .where(and(eq(classStudents.classId, classId), sql`${classStudents.removedAt} is null`));

  const marks = await db
    .select()
    .from(attendance)
    .where(and(eq(attendance.classId, classId), eq(attendance.date, date)));
  const markMap = new Map(marks.map((m) => [m.studentId, m]));

  return jsonOk(
    roster.map((r) => ({
      student: r.student,
      attendance: markMap.get(r.student.id) ?? null,
    })),
  );
}

// Marking attendance is idempotent: re-submitting the same class/date/student combination
// updates the existing row (via the DB unique constraint) instead of creating duplicates.
export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, attendanceMarkSchema);
  if (!parsed.ok) return parsed.response;
  const { classId, date, records } = parsed.data;

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  const studentIds = records.map((r) => r.studentId);
  const validStudents = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.teacherId, auth.user.id), inArray(students.id, studentIds)));
  const validIds = new Set(validStudents.map((s) => s.id));

  const results: (typeof attendance.$inferSelect)[] = [];
  await db.transaction(async (tx) => {
    for (const record of records) {
      if (!validIds.has(record.studentId)) continue;
      const [row] = await tx
        .insert(attendance)
        .values({
          id: newId("att"),
          teacherId: auth.user.id,
          classId,
          studentId: record.studentId,
          date,
          status: record.status,
          note: record.note || null,
          markedBy: auth.user.id,
        })
        .onConflictDoUpdate({
          target: [attendance.classId, attendance.studentId, attendance.date],
          set: { status: record.status, note: record.note || null, markedBy: auth.user.id, updatedAt: new Date() },
        })
        .returning();
      results.push(row);
    }
  });

  await logAudit({
    actorUserId: auth.user.id,
    action: "attendance.mark",
    entityType: "class",
    entityId: classId,
    metadata: { date, count: results.length },
  });

  // Notify absent students' linked accounts, if they have portal access.
  const absentIds = records.filter((r) => r.status === "absent").map((r) => r.studentId);
  if (absentIds.length > 0) {
    const linked = await db
      .select({ userId: students.userId })
      .from(students)
      .where(and(inArray(students.id, absentIds), sql`${students.userId} is not null`));
    await notifyUsers(
      linked.map((l) => l.userId!).filter(Boolean),
      { type: "attendance_update", title: "Attendance recorded", body: `You were marked absent on ${date}.` },
    );
  }

  return jsonOk({ success: true, count: results.length });
}
