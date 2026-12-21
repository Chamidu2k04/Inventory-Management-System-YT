import { NextResponse, type NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

/** POST /api/auth/logout — used by the Logout button (returns JSON). */
export async function POST() {
  return clearSession(ok({ loggedOut: true }));
}

/** GET /api/auth/logout — convenience: clears the cookie and redirects to /login. */
export async function GET(request: NextRequest) {
  return clearSession(NextResponse.redirect(new URL("/login", request.url)));
}
