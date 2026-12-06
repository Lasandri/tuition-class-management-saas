import { db } from "@/db";
import { students } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/api-helpers";
import { logAudit } from "@/lib/audit";

function csvEscape(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  const auth = await requireRole(["teacher"]);
  if (!auth.ok) return auth.response;

  const rows = await db.select().from(students).where(eq(students.teacherId, auth.user.id));

  const headers = [
    "Student Code",
    "Full Name",
    "Grade",
    "School",
    "Phone",
    "Email",
    "Guardian Name",
    "Guardian Phone",
    "Status",
    "Enrollment Date",
  ];
  const lines = [headers.join(",")];
  for (const s of rows) {
    lines.push(
      [s.studentCode, s.fullName, s.grade, s.school, s.phone, s.email, s.guardianName, s.guardianPhone, s.status, s.enrollmentDate]
        .map(csvEscape)
        .join(","),
    );
  }

  await logAudit({ actorUserId: auth.user.id, action: "student.export" });

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="students-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
