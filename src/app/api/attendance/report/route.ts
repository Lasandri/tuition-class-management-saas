import { NextRequest } from "next/server";
import { db } from "@/db";
import { attendance, classes, students } from "@/db/schema";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!classId) return jsonError("classId is required", 400);

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.teacherId, auth.user.id)))
    .limit(1);
  if (!cls) return jsonError("Class not found", 404);

  const conditions = [eq(attendance.classId, classId)];
  if (from) conditions.push(gte(attendance.date, from));
  if (to) conditions.push(lte(attendance.date, to));

  const rows = await db
    .select({
      studentId: attendance.studentId,
      fullName: students.fullName,
      studentCode: students.studentCode,
      present: sql<number>`count(*) filter (where ${attendance.status} = 'present')::int`,
      absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')::int`,
      late: sql<number>`count(*) filter (where ${attendance.status} = 'late')::int`,
      excused: sql<number>`count(*) filter (where ${attendance.status} = 'excused')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .innerJoin(students, eq(attendance.studentId, students.id))
    .where(and(...conditions))
    .groupBy(attendance.studentId, students.fullName, students.studentCode)
    .orderBy(students.fullName);

  return jsonOk(
    rows.map((r) => ({
      ...r,
      percentage: r.total > 0 ? Math.round(((r.present + r.late) / r.total) * 1000) / 10 : 0,
    })),
  );
}
