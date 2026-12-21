import type { NextRequest } from "next/server";
import { fail, isValidId, ok, readJson, withAuth } from "@/lib/api";
import { quotationStatusSchema } from "@/lib/validations";
import Quotation from "@/models/Quotation";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/quotations/:id */
export const GET = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const quotation = await Quotation.findById(id).lean();
  if (!quotation) return fail("Quotation not found", 404);
  return ok(quotation);
});

/** PATCH /api/quotations/:id  { status } — update the quotation status. */
export const PATCH = withAuth<Ctx>(async (request: NextRequest, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const { status } = quotationStatusSchema.parse(await readJson(request));
  const quotation = await Quotation.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!quotation) return fail("Quotation not found", 404);
  return ok(quotation);
});

/** DELETE /api/quotations/:id */
export const DELETE = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const deleted = await Quotation.findByIdAndDelete(id);
  if (!deleted) return fail("Quotation not found", 404);
  return ok({ _id: id });
});
