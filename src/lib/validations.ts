import { z } from "zod";
import { QUOTE_STATUSES, STOCK_REASONS } from "./constants";

/** Optional trimmed string: "" becomes undefined. */
const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  contactPerson: optionalText(120),
  email: z
    .union([z.literal(""), z.email("Invalid email")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  phone: optionalText(40),
  address: optionalText(300),
  notes: optionalText(1000),
});
export type SupplierInput = z.input<typeof supplierSchema>;

const money = z.coerce.number().min(0, "Must be 0 or more");
const wholeNumber = z.coerce.number().int("Must be a whole number").min(0, "Must be 0 or more");

export const inventoryItemSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .max(40)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, "Name is required").max(160),
  category: z.string().trim().min(1, "Category is required").max(80),
  supplier: z
    .union([objectId, z.literal(""), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  costPrice: money,
  sellingPrice: money,
  quantity: wholeNumber.default(0),
  lowStockThreshold: wholeNumber.default(5),
  unit: z.string().trim().max(20).optional().transform((v) => v || "pcs"),
  description: optionalText(1000),
});
export type InventoryItemInput = z.input<typeof inventoryItemSchema>;

export const stockAdjustSchema = z.object({
  amount: z.coerce
    .number()
    .int("Must be a whole number")
    .refine((v) => v !== 0, "Amount cannot be zero"),
  reason: z.enum(STOCK_REASONS).default("adjustment"),
  note: optionalText(300),
});

export const quotationSchema = z.object({
  customerName: z.string().trim().min(1, "Customer name is required").max(160),
  customerEmail: z
    .union([z.literal(""), z.email("Invalid email")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  customerPhone: optionalText(40),
  customerAddress: optionalText(300),
  items: z
    .array(
      z.object({
        item: objectId,
        name: z.string().trim().min(1),
        sku: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
        unitPrice: money,
      }),
    )
    .min(1, "Add at least one item"),
  discount: money.default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  validUntil: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : undefined))
    .refine((d) => !d || !Number.isNaN(d.getTime()), "Invalid date"),
  notes: optionalText(2000),
  status: z.enum(QUOTE_STATUSES).default("draft"),
});

export const quotationStatusSchema = z.object({
  status: z.enum(QUOTE_STATUSES),
});
