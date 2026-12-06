import { NextRequest } from "next/server";
import { db } from "@/db";
import { payments, students } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody, parsePagination } from "@/lib/api-helpers";
import { paymentSchema } from "@/lib/validation";
import { newId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";
import { notifyUser } from "@/lib/notify";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const studentId = url.searchParams.get("studentId");
  const period = url.searchParams.get("period");
  const status = url.searchParams.get("status");
  const { page, pageSize, offset } = parsePagination(req);

  const conditions = [eq(payments.teacherId, auth.user.id)];
  if (studentId) conditions.push(eq(payments.studentId, studentId));
  if (period) conditions.push(eq(payments.period, period));
  if (status && ["paid", "partial", "pending"].includes(status)) {
    conditions.push(eq(payments.status, status as "paid" | "partial" | "pending"));
  }
  const where = and(...conditions);

  const [rows, countRows] = await Promise.all([
    db
      .select({ payment: payments, student: students })
      .from(payments)
      .innerJoin(students, eq(payments.studentId, students.id))
      .where(where)
      .orderBy(desc(payments.paymentDate))
      .limit(pageSize)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(payments).where(where),
  ]);

  return jsonOk({
    data: rows.map((r) => ({ ...r.payment, studentName: r.student.fullName, studentCode: r.student.studentCode })),
    pagination: { page, pageSize, total: countRows[0]?.count ?? 0 },
  });
}

// Duplicate protection: the unique index on (studentId, classId, period) means a second
// attempt to record the same period's payment for the same student+class will fail with a
// clear conflict error rather than silently creating a duplicate charge record.
export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, paymentSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, d.studentId), eq(students.teacherId, auth.user.id)))
    .limit(1);
  if (!student) return jsonError("Student not found", 404);

  const id = newId("pay");
  try {
    await db.insert(payments).values({
      id,
      teacherId: auth.user.id,
      studentId: d.studentId,
      classId: d.classId || null,
      amount: String(d.amount),
      period: d.period,
      paymentDate: d.paymentDate || new Date().toISOString().slice(0, 10),
      method: d.method || "cash",
      status: d.status || "paid",
      reference: d.reference || null,
      notes: d.notes || null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("unique") || message.includes("duplicate")) {
      return jsonError(
        "A payment for this student for this period already exists. Edit the existing record instead.",
        409,
      );
    }
    throw err;
  }

  await logAudit({ actorUserId: auth.user.id, action: "payment.create", entityType: "payment", entityId: id });

  if (student.userId) {
    await notifyUser({
      userId: student.userId,
      type: "payment_confirmation",
      title: "Payment recorded",
      body: `Your payment of LKR ${d.amount.toLocaleString()} for ${d.period} has been recorded.`,
    });
  }

  const [created] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  return jsonOk(created, 201);
}
