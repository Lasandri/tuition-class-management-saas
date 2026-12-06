import { db } from "@/db";
import { subscriptionPlans } from "@/db/schema";
import { eq } from "drizzle-orm";
import { jsonOk } from "@/lib/api-helpers";

export async function GET() {
  const rows = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true));
  return jsonOk(
    rows.map((r) => ({ ...r, features: JSON.parse(r.features) as string[] })),
  );
}
