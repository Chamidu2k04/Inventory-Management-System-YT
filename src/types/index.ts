/**
 * Shared, serializable types used by the client (API response shapes).
 * Mongoose documents are converted to these plain objects via JSON.
 */
import type { QUOTE_STATUSES, STOCK_REASONS, STOCK_STATUSES } from "@/lib/constants";

export type StockReason = (typeof STOCK_REASONS)[number];
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type StockStatus = (typeof STOCK_STATUSES)[number];

export interface Supplier {
  _id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  itemCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  _id: string;
  sku: string;
  name: string;
  category: string;
  supplier: { _id: string; name: string } | null;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  lowStockThreshold: number;
  unit: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockLog {
  _id: string;
  item: string;
  itemName: string;
  changeAmount: number;
  previousQuantity: number;
  newQuantity: number;
  reason: StockReason;
  note?: string;
  createdAt: string;
}

export interface QuotationLine {
  item: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Quotation {
  _id: string;
  quoteNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  items: QuotationLine[];
  subtotal: number;
  discount: number;
  taxRate: number;
  totalAmount: number;
  validUntil?: string;
  notes?: string;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalUnits: number;
  inventoryCostValue: number;
  inventoryRetailValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalSuppliers: number;
  lowStockItems: InventoryItem[];
  recentLogs: StockLog[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
