import type { NextRequest } from "next/server";
import { fail, isValidId, ok, readJson, withAuth } from "@/lib/api";
import { stockAdjustSchema } from "@/lib/validations";
import InventoryItem from "@/models/InventoryItem";
import StockLog from "@/models/StockLog";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/inventory/:id/adjust  { amount: +10 | -3, reason, note }
 *
 * Uses a single atomic update with a guard (`quantity >= -amount`) so stock
 * can never go negative, even with concurrent clicks.
 */
export const POST = withAuth<Ctx>(async (request: NextRequest, { params }) => {
  const { id } = await params;
  if (!isValidId(id)) return fail("Invalid ID", 400);

  const { amount, reason, note } = stockAdjustSchema.parse(await readJson(request));

  const filter = amount < 0 ? { _id: id, quantity: { $gte: -amount } } : { _id: id };
  const updated = await InventoryItem.findOneAndUpdate(
    filter,
    { $inc: { quantity: amount } },
    { returnDocument: "after" },
  ).populate("supplier", "name");

  if (!updated) {
    const exists = await InventoryItem.exists({ _id: id });
    return exists
      ? fail("Not enough stock — quantity cannot go below 0", 400)
      : fail("Item not found", 404);
  }

  const log = await StockLog.create({
    item: updated._id,
    itemName: updated.name,
    changeAmount: amount,
    previousQuantity: updated.quantity - amount,
    newQuantity: updated.quantity,
    reason,
    note,
  });

  return ok({ item: updated.toObject(), log: log.toObject() });
});
