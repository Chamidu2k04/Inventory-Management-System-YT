import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { QUOTE_STATUSES } from "@/lib/constants";

const QuotationLineSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: "InventoryItem" },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const QuotationSchema = new Schema(
  {
    quoteNumber: { type: String, required: true, unique: true }, // e.g. QT-2026-0001
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, trim: true },
    customerPhone: { type: String, trim: true },
    customerAddress: { type: String, trim: true },
    items: { type: [QuotationLineSchema], default: [] },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    validUntil: { type: Date },
    notes: { type: String, trim: true },
    status: { type: String, enum: QUOTE_STATUSES, default: "draft" },
  },
  { timestamps: true },
);

QuotationSchema.index({ createdAt: -1 });

export type QuotationDoc = InferSchemaType<typeof QuotationSchema>;

const Quotation =
  (models.Quotation as Model<QuotationDoc>) ||
  model<QuotationDoc>("Quotation", QuotationSchema);

export default Quotation;
