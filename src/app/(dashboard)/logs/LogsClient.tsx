"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { STOCK_REASONS } from "@/lib/constants";
import { buildQuery, useApi, useDebounce } from "@/lib/client";
import { formatDateTime } from "@/lib/utils";
import type { Paginated, StockLog } from "@/types";
import { ReasonBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";

export function LogsClient() {
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search, 250);

  const { data, error, loading, reload } = useApi<Paginated<StockLog>>(
    `/api/logs${buildQuery({ q: debounced, reason, page, limit: 25 })}`,
  );

  return (
    <div>
      <PageHeader
        title="Stock Logs"
        description="Read-only audit trail of every stock adjustment across your inventory."
      />

      <Card className="mb-4 p-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by item name…"
            className="sm:col-span-2"
          />
          <Select
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by adjustment reason"
          >
            <option value="">All Reasons</option>
            {STOCK_REASONS.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {error && <ErrorBlock message={error} onRetry={reload} />}
        {loading && !data ? (
          <LoadingBlock label="Loading stock logs…" />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            icon={History}
            title={search || reason ? "No matching log entries" : "No stock movements recorded yet"}
            description={
              search || reason
                ? "Try clearing your search or selecting another reason."
                : "Whenever you add items or click + / - on inventory quantities, an audit entry will appear here."
            }
          />
        ) : data ? (
          <>
            <Table>
              <THead>
                <tr>
                  <Th>Timestamp</Th>
                  <Th>Item</Th>
                  <Th>Reason</Th>
                  <Th className="text-right">Change</Th>
                  <Th className="text-right">Before → After</Th>
                  <Th>Note</Th>
                </tr>
              </THead>
              <TBody>
                {data.items.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <Td className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(log.createdAt)}
                    </Td>
                    <Td className="font-medium text-slate-900">{log.itemName}</Td>
                    <Td>
                      <ReasonBadge reason={log.reason} />
                    </Td>
                    <Td className="whitespace-nowrap text-right font-mono text-xs font-semibold">
                      <span
                        className={
                          log.changeAmount > 0 ? "text-emerald-600" : "text-rose-600"
                        }
                      >
                        {log.changeAmount > 0 ? `+${log.changeAmount}` : log.changeAmount}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-right font-mono text-xs text-slate-600">
                      {log.previousQuantity} →{" "}
                      <span className="font-semibold text-slate-900">{log.newQuantity}</span>
                    </Td>
                    <Td className="max-w-xs truncate text-xs text-slate-500">
                      {log.note || "—"}
                    </Td>
                  </tr>
                ))}
              </TBody>
            </Table>

            {data.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                <span>
                  Page {data.page} of {data.pages} · {data.total} total entries
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={data.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={data.page >= data.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </Card>
    </div>
  );
}
