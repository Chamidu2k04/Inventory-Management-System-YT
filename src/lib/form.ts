import type { z } from "zod";

export type FieldErrors = Record<string, string | undefined>;

/** Turns a zod error (or API `details`) into `{ field: "first message" }`. */
export function toFieldErrors(
  details: Record<string, string[] | undefined> | undefined,
): FieldErrors {
  const out: FieldErrors = {};
  for (const [key, messages] of Object.entries(details ?? {})) {
    if (messages?.length) out[key] = messages[0];
  }
  return out;
}

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
