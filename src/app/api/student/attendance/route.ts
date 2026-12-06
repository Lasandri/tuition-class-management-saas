import { db } from "@/db";
import { attendance, classes, students } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  const [summary] = await db
    .select({
      present: sql<number>`count(*) filter (where ${attendance.status} = 'present')::int`,
      absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')::int`,
      late: sql<number>`count(*) filter (where ${attendance.status} = 'late')::int`,
      excused: sql<number>`count(*) filter (where ${attendance.status} = 'excused')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .where(eq(attendance.studentId, student.id));

  const history = await db
    .select({
      id: attendance.id,
      date: attendance.date,
      status: attendance.status,
      note: attendance.note,
      className: classes.name,
    })
    .from(attendance)
    .innerJoin(classes, eq(attendance.classId, classes.id))
    .where(eq(attendance.studentId, student.id))
    .orderBy(desc(attendance.date))
    .limit(100);

  return jsonOk({
    summary,
    percentage: summary && summary.total > 0 ? Math.round(((summary.present + summary.late) / summary.total) * 1000) / 10 : null,
    history,
  });
}
