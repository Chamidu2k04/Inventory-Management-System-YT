import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, z } from "zod";
import mongoose from "mongoose";
import { getRequestSession } from "./auth";
import { connectDB } from "./mongodb";

/**
 * Consistent JSON response helpers.
 *   Success: { data: ... }
 *   Error:   { error: "message", details?: ... }
 */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(error: string, status = 400, details?: unknown) {
  return NextResponse.json(
    details === undefined ? { error } : { error, details },
    { status },
  );
}

/** Converts thrown errors into sensible HTTP responses. */
export function handleError(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof ZodError) {
    return fail("Validation failed", 400, z.flattenError(error).fieldErrors);
  }
  if (error instanceof mongoose.Error.CastError) {
    return fail("Invalid ID", 400);
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return fail(error.message, 400);
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    const field = Object.keys(
      (error as { keyValue?: Record<string, unknown> }).keyValue ?? {},
    )[0];
    return fail(`${field ? field.toUpperCase() : "Value"} already exists`, 400);
  }
  console.error(error);
  return fail("Internal server error", 500);
}

type Handler<C> = (request: NextRequest, context: C) => Promise<Response>;

/**
 * Wraps an API handler with:
 *  1. an auth check (defense in depth — proxy.ts also guards /api),
 *  2. a database connection,
 *  3. centralized error handling.
 */
export function withAuth<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      const session = await getRequestSession(request);
      if (!session) return fail("Unauthorized", 401);
      await connectDB();
      return await handler(request, context);
    } catch (error) {
      return handleError(error);
    }
  };
}

/** Parses JSON body safely (returns {} on empty/invalid JSON so zod reports errors). */
export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function isValidId(id: string): boolean {
  return mongoose.isValidObjectId(id);
}

/** Escapes user input for safe use inside a RegExp. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
