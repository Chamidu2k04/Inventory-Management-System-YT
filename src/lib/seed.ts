/**
 * Optional database seeder (`npm run seed`).
 *
 * Reads `MONGODB_URI` from `.env.local` (via Node's `--env-file-if-exists` flag)
 * and populates sample suppliers, inventory items, stock logs, and a quotation
 * if the database is currently empty. Pass `--reset` to wipe and re-seed.
 */
import mongoose from "mongoose";
import Supplier from "../models/Supplier";
import InventoryItem from "../models/InventoryItem";
import StockLog from "../models/StockLog";
import Quotation from "../models/Quotation";

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("❌ MONGODB_URI is missing. Copy .env.example to .env.local first.");
    process.exit(1);
  }

  const reset = process.argv.includes("--reset");
  await mongoose.connect(uri);
  console.log("Connected to MongoDB.");

  if (reset) {
    await Promise.all([
      Supplier.deleteMany({}),
      InventoryItem.deleteMany({}),
      StockLog.deleteMany({}),
      Quotation.deleteMany({}),
    ]);
    console.log("Cleared existing collections (--reset).");
  } else {
    const existingCount = await InventoryItem.countDocuments();
    if (existingCount > 0) {
      console.log(
        `Database already contains ${existingCount} inventory items. Skipping seed (pass --reset to overwrite).`,
      );
      await mongoose.disconnect();
      return;
    }
  }

  const suppliers = await Supplier.insertMany([
    {
      name: "Northwind Electronics",
      contactPerson: "Elena Vance",
      email: "orders@northwind-elec.example",
      phone: "+1 (555) 204-8810",
      address: "1800 Harbor Blvd, Seattle, WA",
      notes: "Net-30 terms. Ships within 48h.",
    },
    {
      name: "Apex Office & Ergonomics",
      contactPerson: "Marcus Chen",
      email: "sales@apex-ergo.example",
      phone: "+1 (555) 391-4420",
      address: "420 Design Way, Denver, CO",
      notes: "Bulk discount over 25 units.",
    },
    {
      name: "Keystone Cable & Power",
      contactPerson: "Priya Nair",
      email: "support@keystone-power.example",
      phone: "+1 (555) 774-0192",
      address: "95 Logistics Dr, Columbus, OH",
    },
  ]);

  const items = await InventoryItem.insertMany([
    {
      sku: "MON-27-4K",
      name: "27-inch 4K IPS USB-C Monitor",
      category: "Displays",
      supplier: suppliers[0]._id,
      costPrice: 245,
      sellingPrice: 369,
      quantity: 18,
      lowStockThreshold: 5,
      unit: "pcs",
      description: "65W USB-C power delivery, height-adjustable stand.",
    },
    {
      sku: "DOC-TB4-PRO",
      name: "Thunderbolt 4 12-in-1 Docking Station",
      category: "Accessories",
      supplier: suppliers[0]._id,
      costPrice: 120,
      sellingPrice: 189,
      quantity: 4,
      lowStockThreshold: 5,
      unit: "pcs",
      description: "Dual 4K60 display support, 2.5GbE Ethernet.",
    },
    {
      sku: "CHR-ERGO-MESH",
      name: "Ergonomic Mesh Task Chair",
      category: "Furniture",
      supplier: suppliers[1]._id,
      costPrice: 190,
      sellingPrice: 315,
      quantity: 9,
      lowStockThreshold: 4,
      unit: "pcs",
      description: "Adjustable lumbar support and 4D armrests.",
    },
    {
      sku: "DSK-SIT-140",
      name: "Dual-Motor Standing Desk Frame (140cm)",
      category: "Furniture",
      supplier: suppliers[1]._id,
      costPrice: 230,
      sellingPrice: 389,
      quantity: 0,
      lowStockThreshold: 3,
      unit: "pcs",
      description: "Memory keypad, anti-collision sensor.",
    },
    {
      sku: "CBL-USBC-2M",
      name: "Braided USB-C 240W Cable (2m)",
      category: "Cables",
      supplier: suppliers[2]._id,
      costPrice: 6.5,
      sellingPrice: 16,
      quantity: 64,
      lowStockThreshold: 15,
      unit: "pcs",
    },
    {
      sku: "UPS-1500-LCD",
      name: "1500VA Sine-Wave UPS Battery Backup",
      category: "Power",
      supplier: suppliers[2]._id,
      costPrice: 145,
      sellingPrice: 229,
      quantity: 3,
      lowStockThreshold: 5,
      unit: "pcs",
    },
  ]);

  await StockLog.insertMany(
    items
      .filter((i) => i.quantity > 0)
      .map((i) => ({
        item: i._id,
        itemName: i.name,
        changeAmount: i.quantity,
        previousQuantity: 0,
        newQuantity: i.quantity,
        reason: "restock" as const,
        note: "Initial seeded inventory",
      })),
  );

  const year = new Date().getFullYear();
  const quoteLines = [
    {
      item: items[0]._id,
      name: items[0].name,
      sku: items[0].sku,
      quantity: 4,
      unitPrice: items[0].sellingPrice,
      total: 4 * items[0].sellingPrice,
    },
    {
      item: items[1]._id,
      name: items[1].name,
      sku: items[1].sku,
      quantity: 4,
      unitPrice: items[1].sellingPrice,
      total: 4 * items[1].sellingPrice,
    },
  ];
  const subtotal = quoteLines.reduce((sum, l) => sum + l.total, 0);
  const discount = 80;
  const taxRate = 8;
  const totalAmount = Math.round((subtotal - discount) * (1 + taxRate / 100) * 100) / 100;

  await Quotation.create({
    quoteNumber: `QT-${year}-0001`,
    customerName: "Globex Design Studio",
    customerEmail: "procurement@globex-studio.example",
    customerPhone: "+1 (555) 612-9000",
    customerAddress: "500 Congress Ave, Floor 8, Austin, TX",
    items: quoteLines,
    subtotal,
    discount,
    taxRate,
    totalAmount,
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    notes: "Includes standard 3-year manufacturer warranty. Delivery in 5 business days.",
    status: "sent",
  });

  console.log(
    `✅ Seeded ${suppliers.length} suppliers, ${items.length} inventory items, stock logs, and 1 sample quotation.`,
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
