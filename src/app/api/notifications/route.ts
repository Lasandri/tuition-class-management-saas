import { NextRequest } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { requireUser, jsonOk } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const unreadOnly = url.searchParams.get("unreadOnly") === "true";

  const conditions = [eq(notifications.userId, auth.user.id)];
  if (unreadOnly) conditions.push(isNull(notifications.readAt));

  const [rows, unreadCount] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(50),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, auth.user.id), isNull(notifications.readAt))),
  ]);

  return jsonOk({ data: rows, unreadCount: unreadCount[0]?.count ?? 0 });
}
