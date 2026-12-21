import type { Metadata } from "next";
import { QuotationBuilder } from "./QuotationBuilder";

export const metadata: Metadata = { title: "New Quotation" };

export default function NewQuotationPage() {
  return <QuotationBuilder />;
}
