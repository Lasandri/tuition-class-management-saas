import { NextRequest } from "next/server";
import { db } from "@/db";
import { students, users } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";
import { hashPassword } from "@/lib/auth";
import { newId } from "@/lib/ids";
import crypto from "crypto";
import { logAudit } from "@/lib/audit";

// Creates (or resets) a login account for a student so they can access the student portal.
// A temporary password is generated and returned once to the teacher to share with the student.
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, id), eq(students.teacherId, auth.user.id)))
    .limit(1);
  if (!student) return jsonError("Student not found", 404);
  if (!student.email) {
    return jsonError("This student needs an email address before creating portal access", 400);
  }

  const tempPassword = crypto.randomBytes(6).toString("base64url");
  const passwordHash = await hashPassword(tempPassword);

  if (student.userId) {
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, student.userId));
    await logAudit({ actorUserId: auth.user.id, action: "student.portal_reset", entityType: "student", entityId: id });
    return jsonOk({ email: student.email, tempPassword, reset: true });
  }

  const existingUser = await db.select({ id: users.id }).from(users).where(eq(users.email, student.email)).limit(1);
  if (existingUser.length > 0) {
    return jsonError("A user account with this email already exists", 409);
  }

  const userId = newId("usr");
  await db.insert(users).values({
    id: userId,
    role: "student",
    status: "active",
    fullName: student.fullName,
    email: student.email,
    passwordHash,
    ownerTeacherId: auth.user.id,
    emailVerifiedAt: new Date(),
  });
  await db.update(students).set({ userId, updatedAt: new Date() }).where(eq(students.id, id));

  await logAudit({ actorUserId: auth.user.id, action: "student.portal_create", entityType: "student", entityId: id });

  return jsonOk({ email: student.email, tempPassword, reset: false }, 201);
}
