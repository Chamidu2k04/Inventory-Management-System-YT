import type { NextRequest } from "next/server";
import { escapeRegex, ok, withAuth } from "@/lib/api";
import { STOCK_REASONS } from "@/lib/constants";
import StockLog from "@/models/StockLog";

/** GET /api/logs?q=&reason=&page=&limit= — paginated, newest first. */
export const GET = withAuth(async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  const reason = params.get("reason");
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const limit = Math.min(Math.max(Number(params.get("limit")) || 25, 1), 100);

  const filter: Record<string, unknown> = {};
  if (q) filter.itemName = new RegExp(escapeRegex(q), "i");
  if (reason && (STOCK_REASONS as readonly string[]).includes(reason)) filter.reason = reason;

  const [items, total] = await Promise.all([
    StockLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    StockLog.countDocuments(filter),
  ]);

  return ok({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});
