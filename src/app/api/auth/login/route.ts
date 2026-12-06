import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, createSession, setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { jsonError, jsonOk, parseBody, getClientIp } from "@/lib/api-helpers";
import { rateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) return jsonError("Too many login attempts. Please try again later.", 429);

  const parsed = await parseBody(req, loginSchema);
  if (!parsed.ok) return parsed.response;
  const { email, password } = parsed.data;

  const userRl = rateLimit(`login-user:${email}`, 10, 15 * 60 * 1000);
  if (!userRl.allowed) return jsonError("Too many login attempts for this account. Please try again later.", 429);

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || user.deletedAt) {
    await logAudit({ actorUserId: null, action: "auth.login_failed", metadata: { email }, ipAddress: ip });
    return jsonError("Invalid email or password", 401);
  }
  if (user.status === "suspended") {
    return jsonError("This account has been suspended. Contact support.", 403);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await logAudit({ actorUserId: user.id, action: "auth.login_failed", ipAddress: ip });
    return jsonError("Invalid email or password", 401);
  }

  const token = await createSession(user.id, { userAgent: req.headers.get("user-agent"), ipAddress: ip });
  await setSessionCookie(token);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await logAudit({ actorUserId: user.id, action: "auth.login", ipAddress: ip });

  return jsonOk({ id: user.id, fullName: user.fullName, email: user.email, role: user.role });
}
