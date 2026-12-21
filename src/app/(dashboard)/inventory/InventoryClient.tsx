"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Minus, Package, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { STOCK_REASONS } from "@/lib/constants";
import { ApiError, apiFetch, buildQuery, useApi, useDebounce } from "@/lib/client";
import { toFieldErrors, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { formatCurrency, getStockStatus } from "@/lib/utils";
import { inventoryItemSchema, stockAdjustSchema } from "@/lib/validations";
import type { InventoryItem, StockReason, Supplier } from "@/types";
import { StockStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

type ItemFormState = {
  sku: string;
  name: string;
  category: string;
  supplier: string;
  costPrice: string;
  sellingPrice: string;
  quantity: string;
  lowStockThreshold: string;
  unit: string;
  description: string;
};

const emptyForm: ItemFormState = {
  sku: "",
  name: "",
  category: "",
  supplier: "",
  costPrice: "0",
  sellingPrice: "0",
  quantity: "0",
  lowStockThreshold: "5",
  unit: "pcs",
  description: "",
};

function itemToForm(item: InventoryItem): ItemFormState {
  return {
    sku: item.sku,
    name: item.name,
    category: item.category,
    supplier: item.supplier?._id ?? "",
    costPrice: String(item.costPrice),
    sellingPrice: String(item.sellingPrice),
    quantity: String(item.quantity),
    lowStockThreshold: String(item.lowStockThreshold),
    unit: item.unit,
    description: item.description ?? "",
  };
}

export function InventoryClient() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const urlQ = searchParams.get("q") ?? "";
  const urlStatus = searchParams.get("status") ?? "";

  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [search, setSearch] = useState(urlQ);
  const [category, setCategory] = useState("");
  const [supplier, setSupplier] = useState("");
  const [status, setStatus] = useState(urlStatus);

  // Sync URL ?q= when user searches from the global top header (render-time adjustment).
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearch(urlQ);
  }

  const debouncedSearch = useDebounce(search, 250);

  const listUrl = `/api/inventory${buildQuery({
    q: debouncedSearch,
    category,
    supplier,
    status,
  })}`;

  const { data: items, error, loading, reload, setData } = useApi<InventoryItem[]>(listUrl);
  const { data: categories, reload: reloadCategories } = useApi<string[]>(
    "/api/inventory/categories",
  );
  const { data: suppliers } = useApi<Supplier[]>("/api/suppliers");

  // Create / Edit drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<ItemFormState>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  // Quick-adjust custom modal state
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState<StockReason>("restock");
  const [adjustNote, setAdjustNote] = useState("");
  const [adjustBusy, setAdjustBusy] = useState(false);

  // Row +/- busy indicator & Delete confirm
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setDrawerOpen(true);
  }

  function openEdit(item: InventoryItem) {
    setEditing(item);
    setForm(itemToForm(item));
    setErrors({});
    setDrawerOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const parsed = inventoryItemSchema.safeParse({
      ...form,
      supplier: form.supplier || null,
    });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await apiFetch<InventoryItem>(`/api/inventory/${editing._id}`, {
          method: "PUT",
          body: JSON.stringify(parsed.data),
        });
        toast("Item updated");
      } else {
        await apiFetch<InventoryItem>("/api/inventory", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        toast("Item added to inventory");
      }
      setDrawerOpen(false);
      reload();
      reloadCategories();
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(toFieldErrors(err.details));
      }
      toast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  /** One-click -1 / +1 adjustment directly in the table row. */
  async function quickStep(item: InventoryItem, delta: 1 | -1) {
    if (delta < 0 && item.quantity <= 0) return;
    setRowBusyId(item._id);
    try {
      const res = await apiFetch<{ item: InventoryItem }>(`/api/inventory/${item._id}/adjust`, {
        method: "POST",
        body: JSON.stringify({
          amount: delta,
          reason: delta > 0 ? "restock" : "sale",
        }),
      });
      setData((prev) => prev?.map((i) => (i._id === item._id ? res.item : i)));
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setRowBusyId(null);
    }
  }

  function openCustomAdjust(item: InventoryItem) {
    setAdjustTarget(item);
    setAdjustAmount("+10");
    setAdjustReason("restock");
    setAdjustNote("");
  }

  async function handleCustomAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;

    const parsed = stockAdjustSchema.safeParse({
      amount: adjustAmount,
      reason: adjustReason,
      note: adjustNote,
    });
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Invalid adjustment", "error");
      return;
    }

    setAdjustBusy(true);
    try {
      const res = await apiFetch<{ item: InventoryItem }>(
        `/api/inventory/${adjustTarget._id}/adjust`,
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        },
      );
      setData((prev) => prev?.map((i) => (i._id === adjustTarget._id ? res.item : i)));
      toast(`Stock updated (${parsed.data.amount > 0 ? `+${parsed.data.amount}` : parsed.data.amount})`);
      setAdjustTarget(null);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setAdjustBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/inventory/${deleteTarget._id}`, { method: "DELETE" });
      toast(`Deleted ${deleteTarget.name}`);
      reload();
      reloadCategories();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  const hasFilters = Boolean(search || category || supplier || status);

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Manage products, track stock thresholds, and adjust quantities in one click."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        }
      />

      {/* Search & Filters Bar */}
      <Card className="mb-4 p-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, SKU, category…"
            className="sm:col-span-2"
          />
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All Categories</option>
            {(categories ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={supplier} onChange={(e) => setSupplier(e.target.value)} aria-label="Filter by supplier">
            <option value="">All Suppliers</option>
            <option value="none">No Supplier</option>
            {(suppliers ?? []).map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by stock status">
            <option value="">All Stock Status</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </Select>
        </div>
        {hasFilters && (
          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
            <span>Showing {items?.length ?? 0} matching item(s)</span>
            <button
              onClick={() => {
                setSearch("");
                setCategory("");
                setSupplier("");
                setStatus("");
              }}
              className="font-medium text-slate-700 hover:text-slate-900"
            >
              Reset filters
            </button>
          </div>
        )}
      </Card>

      {/* Inventory Table */}
      <Card>
        {error && <ErrorBlock message={error} onRetry={reload} />}
        {loading && !items ? (
          <LoadingBlock label="Loading inventory…" />
        ) : items && items.length === 0 ? (
          <EmptyState
            icon={Package}
            title={hasFilters ? "No matching items" : "No inventory items yet"}
            description={
              hasFilters
                ? "Try clearing your search or changing the active filters."
                : "Add your first product with SKU, pricing, and low-stock alert threshold."
            }
            action={
              !hasFilters && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Add Your First Item
                </Button>
              )
            }
          />
        ) : items ? (
          <Table>
            <THead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th>Supplier</Th>
                <Th className="text-right">Cost / Selling</Th>
                <Th className="text-center">Quick Stock</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {items.map((item) => {
                const stockStatus = getStockStatus(item.quantity, item.lowStockThreshold);
                const busy = rowBusyId === item._id;
                return (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <Td>
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="font-mono text-xs text-slate-500">{item.sku}</p>
                    </Td>
                    <Td>{item.category}</Td>
                    <Td className="text-slate-500">{item.supplier?.name ?? "—"}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <p className="font-medium text-slate-900">
                        {formatCurrency(item.sellingPrice)}
                      </p>
                      <p className="text-xs text-slate-400">
                        Cost {formatCurrency(item.costPrice)}
                      </p>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => quickStep(item, -1)}
                          disabled={busy || item.quantity <= 0}
                          aria-label={`Decrease ${item.name} stock by 1`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => openCustomAdjust(item)}
                          title="Click for custom stock adjustment with reason/note"
                          className="min-w-[4.25rem] rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-center font-mono text-xs font-semibold text-slate-900 transition-colors hover:border-slate-300 hover:bg-slate-100"
                        >
                          {item.quantity} <span className="font-sans font-normal text-slate-500">{item.unit}</span>
                        </button>
                        <button
                          onClick={() => quickStep(item, 1)}
                          disabled={busy}
                          aria-label={`Increase ${item.name} stock by 1`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </Td>
                    <Td>
                      <StockStatusBadge status={stockStatus} />
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openCustomAdjust(item)}
                          title="Adjust stock with reason"
                        >
                          <SlidersHorizontal className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(item)}
                          title="Edit item"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete item"
                          className="hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </TBody>
          </Table>
        ) : null}
      </Card>

      {/* Create / Edit Item Slide-over Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? "Edit Inventory Item" : "New Inventory Item"}
        description={
          editing
            ? `Updating ${editing.sku}`
            : "Add a product with pricing and stock threshold."
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="inventory-item-form" loading={saving}>
              {editing ? "Save Changes" : "Create Item"}
            </Button>
          </>
        }
      >
        <form id="inventory-item-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="SKU" required error={errors.sku}>
              <Input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="LAP-PRO-14"
                invalid={Boolean(errors.sku)}
              />
            </Field>
            <Field label="Category" required error={errors.category}>
              <Input
                list="category-suggestions"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Electronics"
                invalid={Boolean(errors.category)}
              />
              <datalist id="category-suggestions">
                {(categories ?? []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field label="Product Name" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="14-inch Ultrabook Laptop"
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field label="Supplier" error={errors.supplier}>
            <Select
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
            >
              <option value="">— None —</option>
              {(suppliers ?? []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Cost Price" required error={errors.costPrice}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.costPrice}
                onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                invalid={Boolean(errors.costPrice)}
              />
            </Field>
            <Field label="Selling Price" required error={errors.sellingPrice}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                invalid={Boolean(errors.sellingPrice)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity" required error={errors.quantity}>
              <Input
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                invalid={Boolean(errors.quantity)}
              />
            </Field>
            <Field label="Low Stock At" error={errors.lowStockThreshold}>
              <Input
                type="number"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                invalid={Boolean(errors.lowStockThreshold)}
              />
            </Field>
            <Field label="Unit" error={errors.unit}>
              <Input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="pcs"
              />
            </Field>
          </div>

          <Field label="Description" error={errors.description}>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional specs or storage location…"
            />
          </Field>
        </form>
      </Drawer>

      {/* Custom Stock Adjustment Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Adjust Stock"
        description={
          adjustTarget
            ? `${adjustTarget.name} · Current: ${adjustTarget.quantity} ${adjustTarget.unit}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setAdjustTarget(null)}
              disabled={adjustBusy}
            >
              Cancel
            </Button>
            <Button type="submit" form="stock-adjust-form" loading={adjustBusy}>
              Apply Adjustment
            </Button>
          </>
        }
      >
        <form id="stock-adjust-form" onSubmit={handleCustomAdjust} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Change Amount"
              required
              hint="Use + to add or - to deduct (e.g. 10 or -3)"
            >
              <Input
                type="number"
                step="1"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                autoFocus
              />
            </Field>
            <Field label="Reason" required>
              <Select
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value as StockReason)}
              >
                {STOCK_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Note (optional)">
            <Input
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              placeholder="PO #1042, shelf count, damaged box…"
            />
          </Field>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete inventory item?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" (${deleteTarget.sku}) will be permanently removed. Historical stock logs will be preserved.`
            : ""
        }
      />
    </div>
  );
}
