import { NextRequest } from "next/server";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireRole, jsonOk, parsePagination } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;

  const { pageSize, offset } = parsePagination(req);

  const rows = await db
    .select({ log: auditLogs, actorName: users.fullName, actorEmail: users.email })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorUserId, users.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(pageSize)
    .offset(offset);

  return jsonOk(rows.map((r) => ({ ...r.log, actorName: r.actorName, actorEmail: r.actorEmail })));
}
