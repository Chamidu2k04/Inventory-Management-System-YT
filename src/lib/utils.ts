import { CURRENCY, LOCALE } from "./constants";
import type { StockStatus } from "@/types";

/** Joins class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatDate(value: string | Date | undefined | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value: string | Date | undefined | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(LOCALE, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getStockStatus(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
}

/** Rounds to 2 decimal places (avoids floating point noise in money values). */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Shared quotation math, used by both the builder UI and the API. */
export function calculateQuoteTotals(
  items: Array<{ quantity: number; unitPrice: number }>,
  discount: number,
  taxRate: number,
) {
  const subtotal = round2(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0));
  const safeDiscount = Math.min(Math.max(discount || 0, 0), subtotal);
  const taxable = subtotal - safeDiscount;
  const taxAmount = round2((taxable * Math.max(taxRate || 0, 0)) / 100);
  const totalAmount = round2(taxable + taxAmount);
  return { subtotal, discount: round2(safeDiscount), taxAmount, totalAmount };
}
