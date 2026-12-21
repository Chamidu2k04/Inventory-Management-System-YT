import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const SupplierSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

SupplierSchema.index({ name: 1 });

export type SupplierDoc = InferSchemaType<typeof SupplierSchema>;

// Reuse the compiled model during hot reloads.
const Supplier =
  (models.Supplier as Model<SupplierDoc>) ||
  model<SupplierDoc>("Supplier", SupplierSchema);

export default Supplier;
