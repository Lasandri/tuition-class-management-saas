import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, teacherProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, jsonOk, parseBody } from "@/lib/api-helpers";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const [profile] = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, auth.user.id)).limit(1);
  return jsonOk({
    id: auth.user.id,
    fullName: auth.user.fullName,
    email: auth.user.email,
    phone: auth.user.phone,
    bio: profile?.bio ?? "",
    subjectsTaught: profile?.subjectsTaught ?? "",
    businessName: profile?.businessName ?? "",
    address: profile?.address ?? "",
  });
}

const updateSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  subjectsTaught: z.string().trim().max(300).optional().or(z.literal("")),
  businessName: z.string().trim().max(150).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function PUT(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, updateSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  await db.update(users).set({ fullName: d.fullName, phone: d.phone || null, updatedAt: new Date() }).where(eq(users.id, auth.user.id));

  const existing = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, auth.user.id)).limit(1);
  if (existing.length > 0) {
    await db
      .update(teacherProfiles)
      .set({
        bio: d.bio || null,
        subjectsTaught: d.subjectsTaught || null,
        businessName: d.businessName || null,
        address: d.address || null,
        updatedAt: new Date(),
      })
      .where(eq(teacherProfiles.userId, auth.user.id));
  } else {
    await db.insert(teacherProfiles).values({
      userId: auth.user.id,
      bio: d.bio || null,
      subjectsTaught: d.subjectsTaught || null,
      businessName: d.businessName || null,
      address: d.address || null,
    });
  }

  await logAudit({ actorUserId: auth.user.id, action: "teacher.update_profile" });

  return jsonOk({ success: true });
}
