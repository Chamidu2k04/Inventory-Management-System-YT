import type { Metadata } from "next";
import { LogsClient } from "./LogsClient";

export const metadata: Metadata = { title: "Stock Logs" };

export default function LogsPage() {
  return <LogsClient />;
}
