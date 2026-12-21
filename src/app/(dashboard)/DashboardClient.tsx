"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  History,
  Package,
  Plus,
  Truck,
} from "lucide-react";
import { apiFetch, useApi } from "@/lib/client";
import { formatCurrency, formatDateTime, formatNumber, getStockStatus } from "@/lib/utils";
import type { DashboardStats, InventoryItem, StockLog } from "@/types";
import { ReasonBadge, StockStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui/Card";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export function DashboardClient() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<DashboardStats>("/api/dashboard");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function quickRestock(item: InventoryItem, amount = 1) {
    setBusyId(item._id);
    try {
      await apiFetch<{ item: InventoryItem; log: StockLog }>(
        `/api/inventory/${item._id}/adjust`,
        {
          method: "POST",
          body: JSON.stringify({
            amount,
            reason: "restock",
            note: "Quick restock from dashboard",
          }),
        },
      );
      toast(`Restocked +${amount} ${item.unit} of ${item.name}`);
      reload();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live overview of your inventory, low-stock alerts, and recent stock movements."
        actions={
          <>
            <Link href="/quotations/new">
              <Button variant="secondary" size="sm">
                New Quotation
              </Button>
            </Link>
            <Link href="/inventory">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Manage Inventory
              </Button>
            </Link>
          </>
        }
      />

      {error && <ErrorBlock message={error} onRetry={reload} />}

      {loading && !data ? (
        <LoadingBlock label="Loading dashboard…" />
      ) : data ? (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Products"
              value={formatNumber(data.totalProducts)}
              hint={`${formatNumber(data.totalUnits)} total units in stock`}
              icon={Package}
            />
            <KpiCard
              label="Inventory Value"
              value={formatCurrency(data.inventoryCostValue)}
              hint={`Retail: ${formatCurrency(data.inventoryRetailValue)}`}
              icon={DollarSign}
            />
            <KpiCard
              label="Low Stock Alerts"
              value={formatNumber(data.lowStockCount + data.outOfStockCount)}
              hint={`${data.lowStockCount} low · ${data.outOfStockCount} out of stock`}
              icon={AlertTriangle}
              alert={data.lowStockCount + data.outOfStockCount > 0}
            />
            <KpiCard
              label="Total Suppliers"
              value={formatNumber(data.totalSuppliers)}
              hint="Active supplier directory"
              icon={Truck}
            />
          </div>

          {/* Empty inventory welcome banner */}
          {data.totalProducts === 0 && (
            <Card>
              <EmptyState
                icon={Package}
                title="Your inventory is empty"
                description="Start by adding a supplier or creating your first inventory item."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link href="/suppliers">
                      <Button variant="secondary" size="sm">
                        Add Supplier
                      </Button>
                    </Link>
                    <Link href="/inventory">
                      <Button size="sm">
                        <Plus className="h-4 w-4" />
                        Add Your First Item
                      </Button>
                    </Link>
                  </div>
                }
              />
            </Card>
          )}

          {/* Low Stock + Recent Stock Movements */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Low Stock Quick-Action Card */}
            <Card>
              <CardHeader
                title="Low Stock Items"
                description="Click +1 or +5 to restock immediately"
                action={
                  <Link
                    href="/inventory?status=low_stock"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
              {data.lowStockItems.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  All products are healthy and above their low-stock thresholds.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.lowStockItems.map((item) => {
                    const status = getStockStatus(item.quantity, item.lowStockThreshold);
                    const isBusy = busyId === item._id;
                    return (
                      <li
                        key={item._id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {item.name}
                            </p>
                            <StockStatusBadge status={status} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            <span className="font-mono">{item.sku}</span> ·{" "}
                            <span className="font-medium text-slate-700">
                              {item.quantity} {item.unit}
                            </span>{" "}
                            left (min {item.lowStockThreshold})
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => quickRestock(item, 1)}
                            title="Restock +1"
                          >
                            <Plus className="h-3.5 w-3.5" />1
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => quickRestock(item, 5)}
                            title="Restock +5"
                          >
                            <Plus className="h-3.5 w-3.5" />5
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Recent Stock Movements */}
            <Card>
              <CardHeader
                title="Recent Stock Movements"
                description="Last 5 stock adjustments"
                action={
                  <Link
                    href="/logs"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    All logs <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
              {data.recentLogs.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No movements yet"
                  description="Quick stock adjustments will appear here automatically."
                  className="py-10"
                />
              ) : (
                <Table className="min-w-0">
                  <THead>
                    <tr>
                      <Th>Item</Th>
                      <Th>Reason</Th>
                      <Th className="text-right">Change</Th>
                      <Th className="text-right">Time</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {data.recentLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50/70">
                        <Td className="font-medium text-slate-900">{log.itemName}</Td>
                        <Td>
                          <ReasonBadge reason={log.reason} />
                        </Td>
                        <Td className="text-right font-mono text-xs">
                          <span
                            className={
                              log.changeAmount > 0
                                ? "font-semibold text-emerald-600"
                                : "font-semibold text-rose-600"
                            }
                          >
                            {log.changeAmount > 0 ? `+${log.changeAmount}` : log.changeAmount}
                          </span>
                          <span className="ml-1 text-slate-400">→ {log.newQuantity}</span>
                        </Td>
                        <Td className="whitespace-nowrap text-right text-xs text-slate-500">
                          {formatDateTime(log.createdAt)}
                        </Td>
                      </tr>
                    ))}
                  </TBody>
                </Table>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  alert,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Package;
  alert?: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span
          className={
            alert
              ? "flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-200"
              : "flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          }
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </Card>
  );
}
