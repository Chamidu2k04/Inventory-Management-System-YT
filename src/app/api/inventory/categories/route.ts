import { ok, withAuth } from "@/lib/api";
import InventoryItem from "@/models/InventoryItem";

/** GET /api/inventory/categories — distinct category names for filters/autocomplete. */
export const GET = withAuth(async () => {
  const categories = await InventoryItem.distinct("category");
  return ok(categories.filter(Boolean).sort((a, b) => a.localeCompare(b)));
});
