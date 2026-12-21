import { ok, withAuth } from "@/lib/api";
import InventoryItem from "@/models/InventoryItem";
import StockLog from "@/models/StockLog";
import Supplier from "@/models/Supplier";

/** GET /api/dashboard — KPI totals, low-stock items and the latest stock movements. */
export const GET = withAuth(async () => {
  const [totalsAgg, totalSuppliers, lowStockItems, recentLogs] = await Promise.all([
    InventoryItem.aggregate<{
      totalProducts: number;
      totalUnits: number;
      inventoryCostValue: number;
      inventoryRetailValue: number;
      lowStockCount: number;
      outOfStockCount: number;
    }>([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: "$quantity" },
          inventoryCostValue: { $sum: { $multiply: ["$quantity", "$costPrice"] } },
          inventoryRetailValue: { $sum: { $multiply: ["$quantity", "$sellingPrice"] } },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ["$quantity", 0] },
                    { $lte: ["$quantity", "$lowStockThreshold"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockCount: { $sum: { $cond: [{ $lte: ["$quantity", 0] }, 1, 0] } },
        },
      },
    ]),
    Supplier.countDocuments(),
    InventoryItem.find({ $expr: { $lte: ["$quantity", "$lowStockThreshold"] } })
      .populate("supplier", "name")
      .sort({ quantity: 1, name: 1 })
      .limit(8)
      .lean(),
    StockLog.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const totals = totalsAgg[0] ?? {
    totalProducts: 0,
    totalUnits: 0,
    inventoryCostValue: 0,
    inventoryRetailValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  };

  return ok({
    totalProducts: totals.totalProducts,
    totalUnits: totals.totalUnits,
    inventoryCostValue: totals.inventoryCostValue,
    inventoryRetailValue: totals.inventoryRetailValue,
    lowStockCount: totals.lowStockCount,
    outOfStockCount: totals.outOfStockCount,
    totalSuppliers,
    lowStockItems,
    recentLogs,
  });
});
