import type { NextRequest } from "next/server";
import { escapeRegex, ok, readJson, withAuth } from "@/lib/api";
import { inventoryItemSchema } from "@/lib/validations";
import InventoryItem from "@/models/InventoryItem";
import StockLog from "@/models/StockLog";

/**
 * GET /api/inventory?q=&category=&supplier=&status=
 * status: in_stock | low_stock | out_of_stock
 */
export const GET = withAuth(async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  const category = params.get("category");
  const supplier = params.get("supplier");
  const status = params.get("status");
  const limit = Math.min(Number(params.get("limit")) || 500, 1000);

  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { category: rx }];
  }
  if (category) filter.category = category;
  if (supplier) filter.supplier = supplier === "none" ? null : supplier;

  if (status === "out_of_stock") filter.quantity = { $lte: 0 };
  if (status === "low_stock") {
    filter.quantity = { $gt: 0 };
    filter.$expr = { $lte: ["$quantity", "$lowStockThreshold"] };
  }
  if (status === "in_stock") {
    filter.$expr = { $gt: ["$quantity", "$lowStockThreshold"] };
  }

  const items = await InventoryItem.find(filter)
    .populate("supplier", "name")
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();

  return ok(items);
});

/** POST /api/inventory — create an item (logs initial stock if > 0). */
export const POST = withAuth(async (request: NextRequest) => {
  const input = inventoryItemSchema.parse(await readJson(request));
  const item = await InventoryItem.create(input);

  if (item.quantity > 0) {
    await StockLog.create({
      item: item._id,
      itemName: item.name,
      changeAmount: item.quantity,
      previousQuantity: 0,
      newQuantity: item.quantity,
      reason: "restock",
      note: "Initial stock",
    });
  }

  const populated = await item.populate("supplier", "name");
  return ok(populated.toObject(), 201);
});
