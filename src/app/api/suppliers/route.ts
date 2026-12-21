import type { NextRequest } from "next/server";
import { escapeRegex, ok, readJson, withAuth } from "@/lib/api";
import { supplierSchema } from "@/lib/validations";
import Supplier from "@/models/Supplier";
import InventoryItem from "@/models/InventoryItem";

/** GET /api/suppliers?q= — includes `itemCount` (linked inventory items). */
export const GET = withAuth(async (request: NextRequest) => {
  const q = request.nextUrl.searchParams.get("q")?.trim();

  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { contactPerson: rx }, { phone: rx }, { email: rx }];
  }

  const [suppliers, counts] = await Promise.all([
    Supplier.find(filter).sort({ name: 1 }).lean(),
    InventoryItem.aggregate<{ _id: unknown; count: number }>([
      { $match: { supplier: { $ne: null } } },
      { $group: { _id: "$supplier", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return ok(suppliers.map((s) => ({ ...s, itemCount: countMap.get(String(s._id)) ?? 0 })));
});

/** POST /api/suppliers */
export const POST = withAuth(async (request: NextRequest) => {
  const input = supplierSchema.parse(await readJson(request));
  const supplier = await Supplier.create(input);
  return ok({ ...supplier.toObject(), itemCount: 0 }, 201);
});
