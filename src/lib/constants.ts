/**
 * App-wide constants. Edit BUSINESS to change the header printed on PDF quotations.
 */
export const BUSINESS = {
  name: "Acme Supplies Co.",
  tagline: "Quality parts & equipment",
  address: "123 Market Street, Springfield",
  phone: "+1 (555) 010-2030",
  email: "sales@acme-supplies.example",
  website: "www.acme-supplies.example",
};

/** Currency used across the UI and PDFs. */
export const CURRENCY = "USD";
export const LOCALE = "en-US";

/** Default number of days a new quotation remains valid. */
export const QUOTE_VALIDITY_DAYS = 30;

export const STOCK_REASONS = [
  "restock",
  "sale",
  "damaged",
  "adjustment",
  "return",
] as const;

export const QUOTE_STATUSES = ["draft", "sent", "accepted"] as const;

export const STOCK_STATUSES = ["in_stock", "low_stock", "out_of_stock"] as const;
