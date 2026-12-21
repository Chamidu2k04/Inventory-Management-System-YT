import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { QuoteStatus, StockReason, StockStatus } from "@/types";

type Tone = "slate" | "emerald" | "amber" | "rose" | "blue" | "violet";

const tones: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({
  tone = "slate",
  dot,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const stockStatusMap: Record<StockStatus, { label: string; tone: Tone }> = {
  in_stock: { label: "In Stock", tone: "emerald" },
  low_stock: { label: "Low Stock", tone: "amber" },
  out_of_stock: { label: "Out of Stock", tone: "rose" },
};

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const { label, tone } = stockStatusMap[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

const reasonTones: Record<StockReason, Tone> = {
  restock: "emerald",
  sale: "blue",
  damaged: "rose",
  adjustment: "slate",
  return: "violet",
};

export function ReasonBadge({ reason }: { reason: StockReason }) {
  return (
    <Badge tone={reasonTones[reason]} className="capitalize">
      {reason}
    </Badge>
  );
}

const quoteTones: Record<QuoteStatus, Tone> = {
  draft: "slate",
  sent: "blue",
  accepted: "emerald",
};

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge tone={quoteTones[status]} dot className="capitalize">
      {status}
    </Badge>
  );
}
