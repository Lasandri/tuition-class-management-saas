import { NextRequest } from "next/server";
import { db } from "@/db";
import { announcements, announcementRecipients, classStudents, students } from "@/db/schema";
import { and, desc, eq, isNull } from "drizzle-orm";
import { requireUser, requireRole, jsonError, jsonOk, parseBody } from "@/lib/api-helpers";
import { announcementSchema } from "@/lib/validation";
import { newId } from "@/lib/ids";
import { notifyUsers } from "@/lib/notify";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  if (auth.user.role === "teacher") {
    const rows = await db
      .select()
      .from(announcements)
      .where(eq(announcements.teacherId, auth.user.id))
      .orderBy(desc(announcements.createdAt))
      .limit(50);
    return jsonOk(rows);
  }

  if (auth.user.role === "student") {
    const [student] = await db.select().from(students).where(eq(students.userId, auth.user.id)).limit(1);
    if (!student) return jsonOk([]);

    // De-duplicate and filter to relevant audience in application code for clarity.
    const seen = new Set<string>();
    const relevant = [];
    const all = await db
      .select()
      .from(announcements)
      .where(eq(announcements.teacherId, student.teacherId))
      .orderBy(desc(announcements.createdAt))
      .limit(50);
    for (const a of all) {
      if (seen.has(a.id)) continue;
      if (a.audience === "all_students") {
        relevant.push(a);
        seen.add(a.id);
      } else if (a.audience === "class" && a.classId) {
        const enrolled = await db
          .select()
          .from(classStudents)
          .where(and(eq(classStudents.classId, a.classId), eq(classStudents.studentId, student.id), isNull(classStudents.removedAt)))
          .limit(1);
        if (enrolled.length > 0) {
          relevant.push(a);
          seen.add(a.id);
        }
      } else if (a.audience === "selected_students") {
        const targeted = await db
          .select()
          .from(announcementRecipients)
          .where(and(eq(announcementRecipients.announcementId, a.id), eq(announcementRecipients.studentId, student.id)))
          .limit(1);
        if (targeted.length > 0) {
          relevant.push(a);
          seen.add(a.id);
        }
      }
    }
    return jsonOk(relevant);
  }

  return jsonOk([]);
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseBody(req, announcementSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;

  if (d.audience === "class" && !d.classId) {
    return jsonError("classId is required when audience is 'class'", 422);
  }
  if (d.audience === "selected_students" && (!d.studentIds || d.studentIds.length === 0)) {
    return jsonError("studentIds is required when audience is 'selected_students'", 422);
  }

  const id = newId("anc");
  await db.insert(announcements).values({
    id,
    teacherId: auth.user.id,
    classId: d.audience === "class" ? d.classId || null : null,
    audience: d.audience,
    title: d.title,
    body: d.body,
  });

  // Determine recipients to notify in-app.
  let recipientStudentIds: string[] = [];
  if (d.audience === "all_students") {
    const rows = await db
      .select({ id: students.id, userId: students.userId })
      .from(students)
      .where(and(eq(students.teacherId, auth.user.id), eq(students.status, "active")));
    recipientStudentIds = rows.filter((r) => r.userId).map((r) => r.userId!);
  } else if (d.audience === "class" && d.classId) {
    const rows = await db
      .select({ userId: students.userId })
      .from(classStudents)
      .innerJoin(students, eq(classStudents.studentId, students.id))
      .where(and(eq(classStudents.classId, d.classId), isNull(classStudents.removedAt)));
    recipientStudentIds = rows.filter((r) => r.userId).map((r) => r.userId!);
  } else if (d.audience === "selected_students" && d.studentIds) {
    await db.insert(announcementRecipients).values(
      d.studentIds.map((sid) => ({ id: newId("acr"), announcementId: id, studentId: sid })),
    );
    const rows = await db
      .select({ id: students.id, userId: students.userId })
      .from(students)
      .where(and(eq(students.teacherId, auth.user.id)));
    const targetSet = new Set(d.studentIds);
    recipientStudentIds = rows.filter((r) => r.userId && targetSet.has(r.id)).map((r) => r.userId!);
  }

  if (recipientStudentIds.length > 0) {
    await notifyUsers(recipientStudentIds, { type: "announcement", title: d.title, body: d.body });
  }

  await logAudit({ actorUserId: auth.user.id, action: "announcement.create", entityType: "announcement", entityId: id });

  return jsonOk({ id }, 201);
}
