import { db } from "@/db";
import { payments, students } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  const rows = await db
    .select()
    .from(payments)
    .where(eq(payments.studentId, student.id))
    .orderBy(desc(payments.paymentDate))
    .limit(50);

  return jsonOk(rows);
}
