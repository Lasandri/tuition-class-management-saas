import { db } from "@/db";
import { notifications } from "@/db/schema";
import { newId } from "@/lib/ids";

type NotificationType =
  | "announcement"
  | "payment_reminder"
  | "payment_confirmation"
  | "attendance_update"
  | "class_reminder"
  | "subscription_expiry"
  | "security_alert"
  | "system";

// In-app notifications land in the `notifications` table and are polled by the
// client. This keeps the MVP simple (no external push/email infra needed yet).
// Email/SMS/push can be added later behind this same function without touching callers.
export async function notifyUser(params: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
}) {
  await db.insert(notifications).values({
    id: newId("ntf"),
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
  });
}

export async function notifyUsers(
  userIds: string[],
  params: { type: NotificationType; title: string; body: string },
) {
  if (userIds.length === 0) return;
  await db.insert(notifications).values(
    userIds.map((userId) => ({
      id: newId("ntf"),
      userId,
      type: params.type,
      title: params.title,
      body: params.body,
    })),
  );
}
