import { NextRequest } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser, jsonOk, parseBody } from "@/lib/api-helpers";
import { z } from "zod";

const schema = z.object({ id: z.string().min(1).optional(), all: z.boolean().optional() });

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.response;

  if (parsed.data.all) {
    await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.userId, auth.user.id));
    return jsonOk({ success: true });
  }
  if (parsed.data.id) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.id, parsed.data.id), eq(notifications.userId, auth.user.id)));
    return jsonOk({ success: true });
  }
  return jsonOk({ success: false });
}
