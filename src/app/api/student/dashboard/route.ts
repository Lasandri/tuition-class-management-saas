import { db } from "@/db";
import { attendance, classStudents, classes, students, payments } from "@/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  const today = new Date();
  const dayOfWeek = today.getDay();
  const currentPeriod = today.toISOString().slice(0, 7);

  const enrolledClasses = await db
    .select({ cls: classes })
    .from(classStudents)
    .innerJoin(classes, eq(classStudents.classId, classes.id))
    .where(and(eq(classStudents.studentId, student.id), isNull(classStudents.removedAt), eq(classes.status, "active")));

  const todaysClasses = enrolledClasses.filter((c) => c.cls.dayOfWeek === dayOfWeek).map((c) => c.cls);

  const [attendanceStats] = await db
    .select({
      present: sql<number>`count(*) filter (where ${attendance.status} in ('present','late'))::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .where(eq(attendance.studentId, student.id));

  const paymentStatus = await db
    .select()
    .from(payments)
    .where(and(eq(payments.studentId, student.id), eq(payments.period, currentPeriod)));

  return jsonOk({
    studentName: student.fullName,
    studentCode: student.studentCode,
    enrolledClasses: enrolledClasses.map((c) => c.cls),
    todaysClasses,
    attendancePercentage:
      attendanceStats && attendanceStats.total > 0
        ? Math.round((attendanceStats.present / attendanceStats.total) * 1000) / 10
        : null,
    currentMonthPayments: paymentStatus,
  });
}
