import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

const schema = z.object({ status: z.enum(["active", "suspended"]) });

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  if (id === auth.user.id) return jsonError("You cannot change your own account status", 400);

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.response;

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return jsonError("User not found", 404);
  if (target.role === "super_admin") return jsonError("Cannot modify another super admin", 403);

  await db.update(users).set({ status: parsed.data.status, updatedAt: new Date() }).where(eq(users.id, id));
  await logAudit({
    actorUserId: auth.user.id,
    action: parsed.data.status === "suspended" ? "admin.suspend_user" : "admin.restore_user",
    entityType: "user",
    entityId: id,
  });

  return jsonOk({ success: true });
}
