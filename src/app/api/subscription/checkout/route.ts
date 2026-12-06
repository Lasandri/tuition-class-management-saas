import { NextRequest } from "next/server";
import { db } from "@/db";
import { subscriptionPlans, subscriptionPayments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { newId } from "@/lib/ids";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  planCode: z.enum(["free", "basic", "pro", "institute"]),
  billingCycle: z.enum(["monthly", "yearly"]),
  referenceNote: z.string().trim().max(500).optional().or(z.literal("")),
});

// Sri Lanka-friendly flow: online card gateways (e.g. PayHere) require a registered business
// in many cases, so the MVP uses a manual bank-transfer verification flow:
// teacher submits proof -> super admin verifies -> subscription activated.
// This keeps the first version simple while the paperwork for a payment gateway is arranged.
// Structured so a real gateway (PayHere/Stripe) can later plug in at this same endpoint.
export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.code, d.planCode)).limit(1);
  if (!plan) return jsonError("Plan not found", 404);

  const amount = d.billingCycle === "yearly" ? plan.priceYearlyLkr : plan.priceMonthlyLkr;

  if (Number(amount) === 0) {
    return jsonError("Free plan does not require checkout. Use it directly.", 400);
  }

  const idempotencyKey = `${auth.user.id}:${d.planCode}:${d.billingCycle}:${Date.now()}`;
  const id = newId("spy");
  await db.insert(subscriptionPayments).values({
    id,
    teacherId: auth.user.id,
    planId: plan.id,
    billingCycle: d.billingCycle,
    amount,
    method: "bank_transfer",
    referenceNote: d.referenceNote || null,
    status: "pending",
    idempotencyKey,
  });

  await logAudit({
    actorUserId: auth.user.id,
    action: "subscription.checkout_submitted",
    entityType: "subscription_payment",
    entityId: id,
  });

  return jsonOk(
    {
      id,
      amount,
      instructions:
        "Please transfer the amount to Bank: Commercial Bank, A/C Name: TuitionMate (Pvt) Ltd, A/C No: 8001234567, Branch: Colombo 03. Use your registered email as the reference. Your plan will be activated within 24 hours after verification.",
    },
    201,
  );
}
