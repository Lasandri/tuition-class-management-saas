import { NextRequest } from "next/server";
import { db } from "@/db";
import { students, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  return jsonOk({
    fullName: student.fullName,
    studentCode: student.studentCode,
    grade: student.grade,
    school: student.school,
    phone: student.phone,
    email: student.email,
    guardianName: student.guardianName,
    guardianPhone: student.guardianPhone,
    accountEmail: auth.user.email,
  });
}

// Students may only update limited, non-sensitive contact fields on their own profile.
const schema = z.object({
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export async function PUT(req: NextRequest) {
  const auth = await requireRole(["student"]);
  if (!auth.ok) return auth.response;

  const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
  if (!student) return jsonError("No student profile linked to this account", 404);

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.response;

  await db.update(students).set({ phone: parsed.data.phone || null, updatedAt: new Date() }).where(eq(students.id, student.id));
  await logAudit({ actorUserId: auth.user.id, action: "student.self_update", entityType: "student", entityId: student.id });

  // keep users table phone in sync for consistency (not required by RBAC, purely cosmetic)
  await db.update(users).set({ phone: parsed.data.phone || null }).where(eq(users.id, auth.user.id));

  return jsonOk({ success: true });
}
