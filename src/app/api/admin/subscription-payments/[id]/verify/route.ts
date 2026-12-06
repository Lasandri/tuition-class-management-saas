import { NextRequest } from "next/server";
import { db } from "@/db";
import { subscriptionPayments, subscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { z } from "zod";
import { newId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";
import { notifyUser } from "@/lib/notify";

const schema = z.object({ approve: z.boolean() });

// Idempotent: once a subscription_payment row is verified or rejected, it cannot be
// re-processed, preventing double-activation from duplicate admin clicks or retried requests.
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.response;

  const result = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(subscriptionPayments).where(eq(subscriptionPayments.id, id)).limit(1);
    if (!payment) return { ok: false as const, error: "Payment record not found" };
    if (payment.status !== "pending") return { ok: false as const, error: "This payment has already been processed" };

    const newStatus = parsed.data.approve ? "verified" : "rejected";
    await tx
      .update(subscriptionPayments)
      .set({ status: newStatus, verifiedBy: auth.user.id, verifiedAt: new Date() })
      .where(eq(subscriptionPayments.id, id));

    if (parsed.data.approve) {
      const periodMs =
        payment.billingCycle === "yearly" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
      const periodEnd = new Date(Date.now() + periodMs);

      const [existingSub] = await tx.select().from(subscriptions).where(eq(subscriptions.teacherId, payment.teacherId)).limit(1);
      if (existingSub) {
        await tx
          .update(subscriptions)
          .set({
            planId: payment.planId,
            status: "active",
            billingCycle: payment.billingCycle,
            currentPeriodStart: new Date(),
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: false,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.id, existingSub.id));
      } else {
        await tx.insert(subscriptions).values({
          id: newId("sub"),
          teacherId: payment.teacherId,
          planId: payment.planId,
          status: "active",
          billingCycle: payment.billingCycle,
          currentPeriodEnd: periodEnd,
        });
      }
    }

    return { ok: true as const, payment };
  });

  if (!result.ok) return jsonError(result.error, 409);

  await logAudit({
    actorUserId: auth.user.id,
    action: parsed.data.approve ? "admin.verify_payment" : "admin.reject_payment",
    entityType: "subscription_payment",
    entityId: id,
  });

  await notifyUser({
    userId: result.payment.teacherId,
    type: "subscription_expiry",
    title: parsed.data.approve ? "Subscription activated" : "Payment verification failed",
    body: parsed.data.approve
      ? "Your subscription payment was verified and your plan is now active."
      : "We could not verify your subscription payment. Please contact support or resubmit.",
  });

  return jsonOk({ success: true });
}
