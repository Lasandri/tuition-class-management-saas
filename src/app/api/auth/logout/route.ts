import { destroyCurrentSession } from "@/lib/auth";
import { jsonOk } from "@/lib/api-helpers";

export async function POST() {
  await destroyCurrentSession();
  return jsonOk({ success: true });
}
