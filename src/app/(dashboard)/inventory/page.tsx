import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingBlock } from "@/components/ui/Card";
import { InventoryClient } from "./InventoryClient";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading inventory…" />}>
      <InventoryClient />
    </Suspense>
  );
}
