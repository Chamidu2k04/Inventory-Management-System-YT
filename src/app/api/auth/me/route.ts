import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getRequestSession } from "@/lib/auth";

/** GET /api/auth/me — returns the signed-in admin (used by the header). */
export async function GET(request: NextRequest) {
  const session = await getRequestSession(request);
  if (!session) return fail("Unauthorized", 401);
  return ok({ username: session.sub });
}
