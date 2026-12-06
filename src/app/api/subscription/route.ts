import { db } from "@/db";
import { subscriptions, subscriptionPlans, subscriptionPayments } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireRole, jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const [sub] = await db
    .select({ sub: subscriptions, plan: subscriptionPlans })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(eq(subscriptions.teacherId, auth.user.id))
    .limit(1);

  const pendingPayments = await db
    .select()
    .from(subscriptionPayments)
    .where(eq(subscriptionPayments.teacherId, auth.user.id))
    .orderBy(desc(subscriptionPayments.createdAt))
    .limit(10);

  return jsonOk({
    subscription: sub
      ? { ...sub.sub, plan: { ...sub.plan, features: JSON.parse(sub.plan.features) as string[] } }
      : null,
    recentPayments: pendingPayments,
  });
}
