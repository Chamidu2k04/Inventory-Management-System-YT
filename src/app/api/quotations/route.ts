import type { NextRequest } from "next/server";
import { escapeRegex, ok, readJson, withAuth } from "@/lib/api";
import { QUOTE_VALIDITY_DAYS } from "@/lib/constants";
import { calculateQuoteTotals, round2 } from "@/lib/utils";
import { quotationSchema } from "@/lib/validations";
import Quotation from "@/models/Quotation";

/** GET /api/quotations?q=&status= */
export const GET = withAuth(async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  const status = params.get("status");

  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ quoteNumber: rx }, { customerName: rx }, { customerEmail: rx }];
  }
  if (status) filter.status = status;

  const quotations = await Quotation.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  return ok(quotations);
});

/** Finds the next free QT-YYYY-XXXX number for the current year. */
async function nextQuoteNumber(): Promise<string> {
  const prefix = `QT-${new Date().getFullYear()}-`;
  const last = await Quotation.findOne({ quoteNumber: { $regex: `^${prefix}` } })
    .sort({ quoteNumber: -1 })
    .select("quoteNumber")
    .lean();
  const lastSeq = last ? Number(last.quoteNumber.slice(prefix.length)) || 0 : 0;
  return `${prefix}${String(lastSeq + 1).padStart(4, "0")}`;
}

/** POST /api/quotations — totals are always recalculated on the server. */
export const POST = withAuth(async (request: NextRequest) => {
  const input = quotationSchema.parse(await readJson(request));

  const items = input.items.map((line) => ({
    ...line,
    unitPrice: round2(line.unitPrice),
    total: round2(line.quantity * line.unitPrice),
  }));
  const totals = calculateQuoteTotals(items, input.discount, input.taxRate);

  const validUntil =
    input.validUntil ?? new Date(Date.now() + QUOTE_VALIDITY_DAYS * 24 * 60 * 60 * 1000);

  // Retry a few times in case two quotes are created at the same moment.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const quotation = await Quotation.create({
        ...input,
        items,
        validUntil,
        quoteNumber: await nextQuoteNumber(),
        subtotal: totals.subtotal,
        discount: totals.discount,
        taxRate: input.taxRate,
        totalAmount: totals.totalAmount,
      });
      return ok(quotation.toObject(), 201);
    } catch (error) {
      const isDuplicate = (error as { code?: number }).code === 11000;
      if (!isDuplicate || attempt === 2) throw error;
    }
  }
  throw new Error("Could not generate a quote number");
});
