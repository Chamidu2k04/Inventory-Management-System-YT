"use client";

import { useState } from "react";
import { Mail, Pencil, Phone, Plus, Trash2, Truck } from "lucide-react";
import { ApiError, apiFetch, buildQuery, useApi, useDebounce } from "@/lib/client";
import { toFieldErrors, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { supplierSchema } from "@/lib/validations";
import type { Supplier } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { Drawer } from "@/components/ui/Overlay";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, TBody, Td, Th, THead } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

type SupplierForm = {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
};

const emptyForm: SupplierForm = {
  name: "",
  contactPerson: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
};

export function SuppliersClient() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 250);

  const { data: suppliers, error, loading, reload } = useApi<Supplier[]>(
    `/api/suppliers${buildQuery({ q: debounced })}`,
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierForm>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setDrawerOpen(true);
  }

  function openEdit(supplier: Supplier) {
    setEditing(supplier);
    setForm({
      name: supplier.name,
      contactPerson: supplier.contactPerson ?? "",
      email: supplier.email ?? "",
      phone: supplier.phone ?? "",
      address: supplier.address ?? "",
      notes: supplier.notes ?? "",
    });
    setErrors({});
    setDrawerOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const parsed = supplierSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/suppliers/${editing._id}`, {
          method: "PUT",
          body: JSON.stringify(parsed.data),
        });
        toast("Supplier updated");
      } else {
        await apiFetch("/api/suppliers", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        toast("Supplier created");
      }
      setDrawerOpen(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(toFieldErrors(err.details));
      toast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/suppliers/${deleteTarget._id}`, { method: "DELETE" });
      toast(`Deleted ${deleteTarget.name}`);
      reload();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Manage vendor contacts and see how many inventory items each supplier provides."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Supplier
          </Button>
        }
      />

      <Card className="mb-4 p-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by supplier name, contact person, or phone…"
          className="max-w-md"
        />
      </Card>

      <Card>
        {error && <ErrorBlock message={error} onRetry={reload} />}
        {loading && !suppliers ? (
          <LoadingBlock label="Loading suppliers…" />
        ) : suppliers && suppliers.length === 0 ? (
          <EmptyState
            icon={Truck}
            title={search ? "No matching suppliers" : "No suppliers yet"}
            description={
              search
                ? "Try searching with a different keyword."
                : "Add your vendors so you can link them to inventory items."
            }
            action={
              !search && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Add Your First Supplier
                </Button>
              )
            }
          />
        ) : suppliers ? (
          <Table>
            <THead>
              <tr>
                <Th>Supplier</Th>
                <Th>Contact Person</Th>
                <Th>Contact Details</Th>
                <Th>Items Linked</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {suppliers.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/70">
                  <Td>
                    <p className="font-medium text-slate-900">{s.name}</p>
                    {s.address && <p className="truncate text-xs text-slate-500">{s.address}</p>}
                  </Td>
                  <Td>{s.contactPerson || "—"}</Td>
                  <Td>
                    <div className="space-y-0.5 text-xs text-slate-600">
                      {s.email && (
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {s.email}
                        </p>
                      )}
                      {s.phone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {s.phone}
                        </p>
                      )}
                      {!s.email && !s.phone && <span className="text-slate-400">—</span>}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={(s.itemCount ?? 0) > 0 ? "blue" : "slate"}>
                      {s.itemCount ?? 0} {s.itemCount === 1 ? "item" : "items"}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(s)}
                        title="Edit supplier"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(s)}
                        title="Delete supplier"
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

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? "Edit Supplier" : "New Supplier"}
        description="Store contact information and notes for your vendor."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="supplier-form" loading={saving}>
              {editing ? "Save Changes" : "Create Supplier"}
            </Button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={handleSave} className="space-y-4">
          <Field label="Supplier Name" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Northwind Components Ltd."
              invalid={Boolean(errors.name)}
            />
          </Field>
          <Field label="Contact Person" error={errors.contactPerson}>
            <Input
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              placeholder="Jane Doe"
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Email" error={errors.email}>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="orders@vendor.example"
                invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 234-5678"
              />
            </Field>
          </div>
          <Field label="Address" error={errors.address}>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="742 Evergreen Terrace, Suite 200"
            />
          </Field>
          <Field label="Notes" error={errors.notes}>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Lead times, payment terms, account number…"
            />
          </Field>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete supplier?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be deleted. Any linked inventory items (${deleteTarget.itemCount ?? 0}) will remain in inventory with their supplier cleared.`
            : ""
        }
      />
    </div>
  );
}
