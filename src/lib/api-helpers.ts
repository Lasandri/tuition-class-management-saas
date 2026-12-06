import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { ZodError, ZodSchema } from "zod";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function requireUser(): Promise<
  { ok: true; user: CurrentUser } | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, response: jsonError("Authentication required", 401) };
  }
  return { ok: true, user };
}

export async function requireRole(
  roles: CurrentUser["role"][],
): Promise<{ ok: true; user: CurrentUser } | { ok: false; response: NextResponse }> {
  const result = await requireUser();
  if (!result.ok) return result;
  if (!roles.includes(result.user.role)) {
    return { ok: false, response: jsonError("You do not have permission to perform this action", 403) };
  }
  return { ok: true, user: result.user };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function parseBody<T>(
  req: NextRequest,
  schema: ZodSchema<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: jsonError("Invalid JSON body", 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const zerr = parsed.error as ZodError;
    return {
      ok: false,
      response: jsonError(
        "Validation failed",
        422,
        zerr.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

export function parsePagination(req: NextRequest): { page: number; pageSize: number; offset: number } {
  const url = new URL(req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20));
  return { page, pageSize, offset: (page - 1) * pageSize };
}
