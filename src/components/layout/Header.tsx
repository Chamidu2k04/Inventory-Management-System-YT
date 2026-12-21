"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Search } from "lucide-react";
import { apiFetch, useApi } from "@/lib/client";
import { Button } from "@/components/ui/Button";

/** Top bar: mobile menu toggle, global quick search (Ctrl/⌘ + K), admin badge, logout. */
export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const { data: me } = useApi<{ username: string }>("/api/auth/me");

  // Keyboard shortcut: Ctrl+K / ⌘K or "/" focuses the search box.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/inventory?q=${encodeURIComponent(q)}` : "/inventory");
    inputRef.current?.blur();
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const initial = me?.username?.charAt(0).toUpperCase() ?? "A";

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={handleSearch} className="relative max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search inventory by name, SKU, category…"
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-16 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:block">
          Ctrl K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initial}
          </span>
          <div className="leading-tight">
            <p className="text-xs font-medium text-slate-900">{me?.username ?? "Admin"}</p>
            <p className="text-[11px] text-slate-500">Administrator</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={handleLogout} loading={loggingOut}>
          {!loggingOut && <LogOut className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
