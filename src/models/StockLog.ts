import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { STOCK_REASONS } from "@/lib/constants";

const StockLogSchema = new Schema({
  item: { type: Schema.Types.ObjectId, ref: "InventoryItem", required: true },
  // Snapshot of the item name, so logs stay readable if the item is deleted.
  itemName: { type: String, required: true },
  changeAmount: { type: Number, required: true },
  previousQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  reason: { type: String, enum: STOCK_REASONS, default: "adjustment" },
  note: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
});

StockLogSchema.index({ createdAt: -1 });
StockLogSchema.index({ item: 1, createdAt: -1 });

export type StockLogDoc = InferSchemaType<typeof StockLogSchema>;

const StockLog =
  (models.StockLog as Model<StockLogDoc>) ||
  model<StockLogDoc>("StockLog", StockLogSchema);

export default StockLog;
