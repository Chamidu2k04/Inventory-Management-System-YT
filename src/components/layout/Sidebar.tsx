"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  FileText,
  History,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Truck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/quotations", label: "Quotations", icon: FileText },
  { href: "/logs", label: "Stock Logs", icon: History },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  collapsed,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5 px-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={cn(
              "group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              collapsed && "justify-center px-0",
            )}
          >
            <Icon className={cn("h-4 w-4 shrink-0", !active && "text-slate-400 group-hover:text-slate-600")} />
            {!collapsed && label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
        <Boxes className="h-4 w-4" />
      </span>
      {!collapsed && (
        <span className="text-sm font-semibold tracking-tight text-slate-900">Inventory</span>
      )}
    </Link>
  );
}

/** Desktop sidebar (collapsible). */
export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div className={cn("flex h-14 items-center border-b border-slate-200", collapsed ? "justify-center" : "px-5")}>
        <Brand collapsed={collapsed} />
      </div>
      <div className="flex-1 py-4">
        <NavLinks collapsed={collapsed} />
      </div>
      <div className="border-t border-slate-200 p-3">
        <button
          onClick={onToggle}
          className={cn(
            "flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900",
            collapsed && "justify-center px-0",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}

/** Mobile slide-in navigation. */
export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="animate-fade-in absolute inset-0 bg-slate-900/30" onClick={onClose} />
      <aside className="animate-slide-in-left relative flex h-full w-64 flex-col border-r border-slate-200 bg-white shadow-xl">
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
          <Brand />
          <button onClick={onClose} aria-label="Close menu" className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="py-4">
          <NavLinks onNavigate={onClose} />
        </div>
      </aside>
    </div>
  );
}
