import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { requireRole, jsonOk, parsePagination } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();
  const role = url.searchParams.get("role");
  const { page, pageSize, offset } = parsePagination(req);

  const conditions = [];
  if (search) {
    conditions.push(or(ilike(users.fullName, `%${search}%`), ilike(users.email, `%${search}%`))!);
  }
  if (role && ["super_admin", "institute_admin", "teacher", "student", "parent", "staff"].includes(role)) {
    conditions.push(eq(users.role, role as typeof users.$inferSelect.role));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(users).where(where),
  ]);

  return jsonOk({ data: rows, pagination: { page, pageSize, total: countRows[0]?.count ?? 0 } });
}
