import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const InventoryItemSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    supplier: { type: Schema.Types.ObjectId, ref: "Supplier", default: null },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    unit: { type: String, default: "pcs", trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true },
);

// Full-text index for keyword search + standard indexes for filters/sorting.
InventoryItemSchema.index({ name: "text", sku: "text", category: "text" });
InventoryItemSchema.index({ name: 1 });
InventoryItemSchema.index({ category: 1 });
InventoryItemSchema.index({ supplier: 1 });

export type InventoryItemDoc = InferSchemaType<typeof InventoryItemSchema>;

const InventoryItem =
  (models.InventoryItem as Model<InventoryItemDoc>) ||
  model<InventoryItemDoc>("InventoryItem", InventoryItemSchema);

export default InventoryItem;
