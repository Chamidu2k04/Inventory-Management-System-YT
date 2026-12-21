"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, FileText, Plus, Trash2 } from "lucide-react";
import { QUOTE_STATUSES } from "@/lib/constants";
import { apiFetch, buildQuery, useApi, useDebounce } from "@/lib/client";
import { downloadQuotationPdf } from "@/lib/pdf";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Quotation, QuoteStatus } from "@/types";
import { QuoteStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export function QuotationsClient() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debounced = useDebounce(search, 250);

  const { data: quotes, error, loading, reload, setData } = useApi<Quotation[]>(
    `/api/quotations${buildQuery({ q: debounced, status: statusFilter })}`,
  );

  const [deleteTarget, setDeleteTarget] = useState<Quotation | null>(null);

  async function updateStatus(quote: Quotation, status: QuoteStatus) {
    try {
      const updated = await apiFetch<Quotation>(`/api/quotations/${quote._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setData((prev) => prev?.map((q) => (q._id === quote._id ? updated : q)));
      toast(`Marked ${quote.quoteNumber} as ${status}`);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/quotations/${deleteTarget._id}`, { method: "DELETE" });
      toast(`Deleted ${deleteTarget.quoteNumber}`);
      reload();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Build itemized price quotes from live inventory and export printable A4 PDFs."
        actions={
          <Link href="/quotations/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Quotation
            </Button>
          </Link>
        }
      />

      <Card className="mb-4 p-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search quote number or customer…"
            className="sm:col-span-2"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by quotation status"
          >
            <option value="">All Statuses</option>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {error && <ErrorBlock message={error} onRetry={reload} />}
        {loading && !quotes ? (
          <LoadingBlock label="Loading quotations…" />
        ) : quotes && quotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={search || statusFilter ? "No matching quotations" : "No quotations yet"}
            description={
              search || statusFilter
                ? "Try clearing your search or status filter."
                : "Create a professional PDF quotation in seconds using items from your inventory."
            }
            action={
              !search &&
              !statusFilter && (
                <Link href="/quotations/new">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Create Your First Quotation
                  </Button>
                </Link>
              )
            }
          />
        ) : quotes ? (
          <Table>
            <THead>
              <tr>
                <Th>Quote #</Th>
                <Th>Customer</Th>
                <Th>Items</Th>
                <Th>Date / Valid Until</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {quotes.map((q) => (
                <tr key={q._id} className="hover:bg-slate-50/70">
                  <Td className="font-mono text-xs font-semibold text-slate-900">
                    {q.quoteNumber}
                  </Td>
                  <Td>
                    <p className="font-medium text-slate-900">{q.customerName}</p>
                    {(q.customerEmail || q.customerPhone) && (
                      <p className="text-xs text-slate-500">
                        {q.customerEmail || q.customerPhone}
                      </p>
                    )}
                  </Td>
                  <Td className="text-xs text-slate-600">
                    {q.items.length} {q.items.length === 1 ? "line" : "lines"}
                  </Td>
                  <Td className="whitespace-nowrap text-xs">
                    <p className="text-slate-700">{formatDate(q.createdAt)}</p>
                    {q.validUntil && (
                      <p className="text-slate-400">Valid to {formatDate(q.validUntil)}</p>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-right font-semibold text-slate-900">
                    {formatCurrency(q.totalAmount)}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <QuoteStatusBadge status={q.status} />
                      <select
                        aria-label={`Change status for ${q.quoteNumber}`}
                        value={q.status}
                        onChange={(e) => updateStatus(q, e.target.value as QuoteStatus)}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-600 hover:border-slate-300 focus:outline-none"
                      >
                        {QUOTE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => downloadQuotationPdf(q)}
                        title="Download PDF"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(q)}
                        title="Delete quotation"
                        className="hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        ) : null}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete quotation?"
        description={
          deleteTarget
            ? `Quotation ${deleteTarget.quoteNumber} for "${deleteTarget.customerName}" will be permanently deleted.`
            : ""
        }
      />
    </div>
  );
}
