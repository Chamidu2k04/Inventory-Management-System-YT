import type { NextRequest } from "next/server";
import { fail, isValidId, ok, readJson, withAuth } from "@/lib/api";
import { inventoryItemSchema } from "@/lib/validations";
import InventoryItem from "@/models/InventoryItem";
import StockLog from "@/models/StockLog";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/inventory/:id */
export const GET = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const item = await InventoryItem.findById(id).populate("supplier", "name").lean();
  if (!item) return fail("Item not found", 404);
  return ok(item);
});

/**
 * PUT /api/inventory/:id — update item details.
 * If the quantity changes here, a StockLog "adjustment" entry is written too.
 */
export const PUT = withAuth<Ctx>(async (request: NextRequest, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const input = inventoryItemSchema.parse(await readJson(request));
  const existing = await InventoryItem.findById(id);
  if (!existing) return fail("Item not found", 404);

  const previousQuantity = existing.quantity;
  existing.set(input);
  await existing.save();

  if (existing.quantity !== previousQuantity) {
    await StockLog.create({
      item: existing._id,
      itemName: existing.name,
      changeAmount: existing.quantity - previousQuantity,
      previousQuantity,
      newQuantity: existing.quantity,
      reason: "adjustment",
      note: "Edited via item form",
    });
  }

  const populated = await existing.populate("supplier", "name");
  return ok(populated.toObject());
});

/** DELETE /api/inventory/:id — stock logs are kept (they store an itemName snapshot). */
export const DELETE = withAuth<Ctx>(async (_request, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const deleted = await InventoryItem.findByIdAndDelete(id);
  if (!deleted) return fail("Item not found", 404);
  return ok({ _id: id });
});
