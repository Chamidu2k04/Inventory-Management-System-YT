import type { Metadata } from "next";
import { QuotationsClient } from "./QuotationsClient";

export const metadata: Metadata = { title: "Quotations" };

export default function QuotationsPage() {
  return <QuotationsClient />;
}
