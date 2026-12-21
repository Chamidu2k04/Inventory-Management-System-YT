import type { NextRequest } from "next/server";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { verifyCredentials } from "@/lib/auth";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { loginSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  try {
    const parsed = loginSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return fail("Username and password are required", 400);
    }

    const { username, password } = parsed.data;
    if (!verifyCredentials(username, password)) {
      return fail("Invalid username or password", 401);
    }

    const token = await signSession(username);
    const response = ok({ username });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    return handleError(error);
  }
}
