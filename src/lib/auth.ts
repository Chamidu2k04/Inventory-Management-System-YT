import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";

/**
 * Constant-time string comparison. Both values are hashed first so the
 * buffers always have equal length (timingSafeEqual requires that).
 */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Checks the submitted credentials against ADMIN_USERNAME / ADMIN_PASSWORD. */
export function verifyCredentials(username: string, password: string): boolean {
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (!adminUser || !adminPass) {
    throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env.local.");
  }
  // Evaluate both comparisons so timing doesn't reveal which one failed.
  const userOk = safeEqual(username, adminUser);
  const passOk = safeEqual(password, adminPass);
  return userOk && passOk;
}

/** Reads and verifies the session cookie from an incoming API request. */
export async function getRequestSession(
  request: NextRequest,
): Promise<SessionPayload | null> {
  return verifySession(request.cookies.get(SESSION_COOKIE)?.value);
}
