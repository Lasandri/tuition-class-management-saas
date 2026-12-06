import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/api-helpers";
import { verifyPassword, hashPassword } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validation";
import { jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { notifyUser } from "@/lib/notify";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, changePasswordSchema);
  if (!parsed.ok) return parsed.response;

  const valid = await verifyPassword(parsed.data.currentPassword, auth.user.passwordHash);
  if (!valid) return jsonError("Current password is incorrect", 400);

  const newHash = await hashPassword(parsed.data.newPassword);
  await db.update(users).set({ passwordHash: newHash, updatedAt: new Date() }).where(eq(users.id, auth.user.id));

  await notifyUser({
    userId: auth.user.id,
    type: "security_alert",
    title: "Password changed",
    body: "Your account password was changed successfully.",
  });
  await logAudit({ actorUserId: auth.user.id, action: "auth.change_password" });

  return jsonOk({ success: true });
}
