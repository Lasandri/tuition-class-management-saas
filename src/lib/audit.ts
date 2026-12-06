import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { newId } from "@/lib/ids";

export async function logAudit(params: {
  actorUserId: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await db.insert(auditLogs).values({
      id: newId("aud"),
      actorUserId: params.actorUserId,
      action: params.action,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    // Audit logging must never break the primary request flow.
    console.error("Failed to write audit log", err);
  }
}
