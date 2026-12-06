import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, subscriptions, subscriptionPlans } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, createSession, setSessionCookie } from "@/lib/auth";
import { newId } from "@/lib/ids";
import { registerSchema } from "@/lib/validation";
import { jsonError, jsonOk, parseBody, getClientIp } from "@/lib/api-helpers";
import { rateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { TRIAL_DAYS } from "@/lib/plan-limits";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return jsonError("Too many attempts. Please try again later.", 429);

  const parsed = await parseBody(req, registerSchema);
  if (!parsed.ok) return parsed.response;
  const { fullName, email, phone, password, role } = parsed.data;

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return jsonError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(password);
  const userId = newId("usr");

  await db.insert(users).values({
    id: userId,
    role,
    status: "active",
    fullName,
    email,
    phone: phone || null,
    passwordHash,
  });

  // Teachers get a free-tier trial subscription automatically so the product is usable immediately.
  if (role === "teacher") {
    const [freePlan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.code, "free")).limit(1);
    if (freePlan) {
      await db.insert(subscriptions).values({
        id: newId("sub"),
        teacherId: userId,
        planId: freePlan.id,
        status: "trialing",
        billingCycle: "monthly",
        currentPeriodEnd: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
      });
    }
  }

  const token = await createSession(userId, { userAgent: req.headers.get("user-agent"), ipAddress: ip });
  await setSessionCookie(token);
  await logAudit({ actorUserId: userId, action: "user.register", entityType: "user", entityId: userId, ipAddress: ip });

  return jsonOk({ id: userId, fullName, email, role }, 201);
}
