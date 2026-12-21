"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Plus, Save, Trash2 } from "lucide-react";
import { QUOTE_STATUSES, QUOTE_VALIDITY_DAYS } from "@/lib/constants";
import { ApiError, apiFetch, buildQuery, useApi, useDebounce } from "@/lib/client";
import { toFieldErrors, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { downloadQuotationPdf } from "@/lib/pdf";
import { calculateQuoteTotals, formatCurrency, round2 } from "@/lib/utils";
import { quotationSchema } from "@/lib/validations";
import type { InventoryItem, Quotation, QuoteStatus } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

type BuilderLine = {
  item: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  available: number;
};

export function QuotationBuilder() {
  const router = useRouter();
  const toast = useToast();

  // Customer & Quote metadata
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [validUntil, setValidUntil] = useState("");

  useEffect(() => {
    const d = new Date(Date.now() + QUOTE_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
    const id = requestAnimationFrame(() => setValidUntil(d.toISOString().slice(0, 10)));
    return () => cancelAnimationFrame(id);
  }, []);
  const [status, setStatus] = useState<QuoteStatus>("draft");
  const [notes, setNotes] = useState("Prices valid until the date stated above.");
  const [discount, setDiscount] = useState("0");
  const [taxRate, setTaxRate] = useState("0");

  // Line items & live inventory picker
  const [lines, setLines] = useState<BuilderLine[]>([]);
  const [pickerQuery, setPickerQuery] = useState("");
  const debouncedPicker = useDebounce(pickerQuery, 200);
  const { data: pickerItems } = useApi<InventoryItem[]>(
    `/api/inventory${buildQuery({ q: debouncedPicker, limit: 20 })}`,
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [savingMode, setSavingMode] = useState<"save" | "pdf" | null>(null);

  const totals = useMemo(
    () => calculateQuoteTotals(lines, Number(discount) || 0, Number(taxRate) || 0),
    [lines, discount, taxRate],
  );

  function addItem(inv: InventoryItem) {
    setLines((prev) => {
      const existing = prev.find((l) => l.item === inv._id);
      if (existing) {
        return prev.map((l) =>
          l.item === inv._id ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        ...prev,
        {
          item: inv._id,
          sku: inv.sku,
          name: inv.name,
          quantity: 1,
          unitPrice: inv.sellingPrice,
          available: inv.quantity,
        },
      ];
    });
  }

  function updateLine(itemId: string, patch: Partial<Pick<BuilderLine, "quantity" | "unitPrice">>) {
    setLines((prev) =>
      prev.map((l) => (l.item === itemId ? { ...l, ...patch } : l)),
    );
  }

  function removeLine(itemId: string) {
    setLines((prev) => prev.filter((l) => l.item !== itemId));
  }

  async function submitQuote(downloadPdf: boolean) {
    setErrors({});
    const payload = {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      validUntil,
      status,
      notes,
      discount: Number(discount) || 0,
      taxRate: Number(taxRate) || 0,
      items: lines.map((l) => ({
        item: l.item,
        name: l.name,
        sku: l.sku,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
      })),
    };

    const parsed = quotationSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      toast(parsed.error.issues[0]?.message ?? "Please check the form", "error");
      return;
    }

    setSavingMode(downloadPdf ? "pdf" : "save");
    try {
      const saved = await apiFetch<Quotation>("/api/quotations", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast(`Saved quotation ${saved.quoteNumber}`);
      if (downloadPdf) {
        downloadQuotationPdf(saved);
      }
      router.push("/quotations");
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(toFieldErrors(err.details));
      toast((err as Error).message, "error");
    } finally {
      setSavingMode(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="New Quotation"
        description="Select products from live inventory, customize pricing, and export to PDF."
        actions={
          <Link href="/quotations">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Quotations
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Customer + Item Picker + Line Items */}
        <div className="space-y-6 lg:col-span-2">
          {/* Customer Details */}
          <Card>
            <CardHeader title="Customer Details" description="Who this quotation is prepared for" />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Customer / Company Name" required error={errors.customerName}>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Globex Corporation"
                  invalid={Boolean(errors.customerName)}
                />
              </Field>
              <Field label="Email" error={errors.customerEmail}>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="purchasing@globex.example"
                  invalid={Boolean(errors.customerEmail)}
                />
              </Field>
              <Field label="Phone" error={errors.customerPhone}>
                <Input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 900-1234"
                />
              </Field>
              <Field label="Address" error={errors.customerAddress}>
                <Input
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="450 Industrial Pkwy, Austin, TX"
                />
              </Field>
            </div>
          </Card>

          {/* Inventory Picker */}
          <Card>
            <CardHeader
              title="Add Items from Inventory"
              description="Search by product name, SKU, or category and click to add"
            />
            <div className="space-y-3 p-5">
              <SearchInput
                value={pickerQuery}
                onChange={setPickerQuery}
                placeholder="Search live inventory…"
              />
              <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                {!pickerItems || pickerItems.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    {pickerQuery
                      ? "No inventory items match your search."
                      : "No items in inventory yet. Add items on the Inventory page first."}
                  </p>
                ) : (
                  pickerItems.map((inv) => (
                    <div
                      key={inv._id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{inv.name}</p>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono">{inv.sku}</span> · {inv.category} ·{" "}
                          {inv.quantity} {inv.unit} in stock
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-xs font-medium text-slate-700">
                          {formatCurrency(inv.sellingPrice)}
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => addItem(inv)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>

          {/* Quotation Line Items */}
          <Card>
            <CardHeader
              title={`Quotation Items (${lines.length})`}
              description="Adjust quantities or customize unit prices for this quote"
            />
            {lines.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                No items added yet. Pick one or more products above.
              </div>
            ) : (
              <Table className="min-w-[540px]">
                <THead>
                  <tr>
                    <Th>Item</Th>
                    <Th className="w-24">Qty</Th>
                    <Th className="w-32">Unit Price</Th>
                    <Th className="text-right">Line Total</Th>
                    <Th className="w-12" />
                  </tr>
                </THead>
                <TBody>
                  {lines.map((line) => (
                    <tr key={line.item}>
                      <Td>
                        <p className="font-medium text-slate-900">{line.name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {line.sku} · {line.available} available
                        </p>
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={line.quantity}
                          onChange={(e) =>
                            updateLine(line.item, {
                              quantity: Math.max(1, parseInt(e.target.value || "1", 10)),
                            })
                          }
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitPrice}
                          onChange={(e) =>
                            updateLine(line.item, {
                              unitPrice: Math.max(0, parseFloat(e.target.value || "0")),
                            })
                          }
                        />
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold text-slate-900">
                        {formatCurrency(round2(line.quantity * line.unitPrice))}
                      </Td>
                      <Td className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLine(line.item)}
                          aria-label={`Remove ${line.name}`}
                          className="hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </div>

        {/* Right col: Metadata, Totals & Save/PDF buttons */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Quote Settings & Totals" />
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Valid Until">
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </Field>
                <Field label="Status">
                  <Select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Discount ($)">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                  />
                </Field>
                <Field label="Tax Rate (%)">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Notes / Terms">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery timeline, warranty, payment terms…"
                />
              </Field>

              {/* Live Totals */}
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatCurrency(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Discount</span>
                  <span className="font-mono">-{formatCurrency(totals.discount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({Number(taxRate) || 0}%)</span>
                  <span className="font-mono">{formatCurrency(totals.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                  <span>Grand Total</span>
                  <span className="font-mono">{formatCurrency(totals.totalAmount)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button
                  type="button"
                  onClick={() => submitQuote(true)}
                  loading={savingMode === "pdf"}
                  disabled={savingMode !== null}
                  className="w-full"
                >
                  <Download className="h-4 w-4" />
                  Save & Download PDF
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => submitQuote(false)}
                  loading={savingMode === "save"}
                  disabled={savingMode !== null}
                  className="w-full"
                >
                  <Save className="h-4 w-4" />
                  Save Quotation Only
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
