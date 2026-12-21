import type { NextRequest } from "next/server";
import { fail, isValidId, ok, readJson, withAuth } from "@/lib/api";
import { supplierSchema } from "@/lib/validations";
import Supplier from "@/models/Supplier";
import InventoryItem from "@/models/InventoryItem";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/suppliers/:id */
export const GET = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const supplier = await Supplier.findById(id).lean();
  if (!supplier) return fail("Supplier not found", 404);
  const itemCount = await InventoryItem.countDocuments({ supplier: id });
  return ok({ ...supplier, itemCount });
});

/** PUT /api/suppliers/:id */
export const PUT = withAuth<Ctx>(async (request: NextRequest, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const input = supplierSchema.parse(await readJson(request));
  // $set provided fields; $unset optional fields that were cleared.
  const entries = Object.entries(input);
  const set = Object.fromEntries(entries.filter(([, v]) => v !== undefined));
  const unset = Object.fromEntries(
    (["contactPerson", "email", "phone", "address", "notes"] as const)
      .filter((key) => input[key] === undefined)
      .map((key) => [key, 1]),
  );

  const supplier = await Supplier.findByIdAndUpdate(
    id,
    { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!supplier) return fail("Supplier not found", 404);

  const itemCount = await InventoryItem.countDocuments({ supplier: id });
  return ok({ ...supplier, itemCount });
});

/** DELETE /api/suppliers/:id — linked items are kept but unlinked. */
export const DELETE = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const deleted = await Supplier.findByIdAndDelete(id);
  if (!deleted) return fail("Supplier not found", 404);

  await InventoryItem.updateMany({ supplier: id }, { $set: { supplier: null } });
  return ok({ _id: id });
});
