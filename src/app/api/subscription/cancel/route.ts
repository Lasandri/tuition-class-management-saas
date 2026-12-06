import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk } from "@/lib/api-helpers";
import { logAudit } from "@/lib/audit";
import { notifyUser } from "@/lib/notify";

export async function POST() {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.teacherId, auth.user.id)).limit(1);
  if (!sub) return jsonError("No active subscription found", 404);

  // Cancel at period end rather than immediately, so the teacher keeps access they already paid for.
  await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id));

  await notifyUser({
    userId: auth.user.id,
    type: "subscription_expiry",
    title: "Subscription cancellation scheduled",
    body: `Your plan will remain active until ${new Date(sub.currentPeriodEnd).toDateString()}, then move to the Free plan.`,
  });
  await logAudit({ actorUserId: auth.user.id, action: "subscription.cancel_requested", entityType: "subscription", entityId: sub.id });

  return jsonOk({ success: true });
}
