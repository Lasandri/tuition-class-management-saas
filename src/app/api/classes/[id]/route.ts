import { NextRequest } from "next/server";
import { db } from "@/db";
import { classes } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { classSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

async function getOwnedClass(teacherId: string, classId: string) {
  const [row] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.teacherId, teacherId)))
    .limit(1);
  return row;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const cls = await getOwnedClass(auth.user.id, id);
  if (!cls) return jsonError("Class not found", 404);
  return jsonOk(cls);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const cls = await getOwnedClass(auth.user.id, id);
  if (!cls) return jsonError("Class not found", 404);

  const parsed = await parseBody(req, classSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  await db
    .update(classes)
    .set({
      name: d.name,
      subject: d.subject || null,
      grade: d.grade || null,
      description: d.description || null,
      location: d.location || null,
      mode: d.mode || "offline",
      dayOfWeek: d.dayOfWeek ?? null,
      startTime: d.startTime || null,
      endTime: d.endTime || null,
      maxStudents: d.maxStudents ?? null,
      monthlyFee: d.monthlyFee != null ? String(d.monthlyFee) : null,
      status: d.status || cls.status,
      updatedAt: new Date(),
    })
    .where(eq(classes.id, id));

  await logAudit({ actorUserId: auth.user.id, action: "class.update", entityType: "class", entityId: id });

  const [updated] = await db.select().from(classes).where(eq(classes.id, id)).limit(1);
  return jsonOk(updated);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const cls = await getOwnedClass(auth.user.id, id);
  if (!cls) return jsonError("Class not found", 404);

  await db.update(classes).set({ status: "archived", updatedAt: new Date() }).where(eq(classes.id, id));
  await logAudit({ actorUserId: auth.user.id, action: "class.archive", entityType: "class", entityId: id });

  return jsonOk({ success: true });
}
