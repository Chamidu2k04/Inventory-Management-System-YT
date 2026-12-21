"use client";

import { useCallback, useEffect, useState } from "react";

/** Error thrown by apiFetch, carrying HTTP status and field errors. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

/**
 * Fetch wrapper for our JSON API. Unwraps `{ data }`, throws ApiError on
 * failure, and sends the user to /login if the session has expired.
 */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));

  if (res.status === 401 && !url.startsWith("/api/auth/login")) {
    const loginUrl = new URL("/login", window.location.origin);
    loginUrl.searchParams.set("from", window.location.pathname);
    window.location.replace(loginUrl.toString());
  }
  if (!res.ok) {
    throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status, body.details);
  }
  return body.data as T;
}

/**
 * Minimal data-fetching hook. Keeps the previous data while refetching
 * (nice for debounced search) and exposes `reload()` and `setData()`.
 */
export function useApi<T>(url: string | null) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({
    key: null,
  });

  const key = url ? `${url}#${version}` : null;

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const requestKey = `${url}#${version}`;
    apiFetch<T>(url)
      .then((data) => {
        if (!cancelled) setState({ key: requestKey, data });
      })
      .catch((err: Error) => {
        if (!cancelled) setState((s) => ({ key: requestKey, data: s.data, error: err.message }));
      });
    return () => {
      cancelled = true;
    };
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater: (prev: T | undefined) => T | undefined) =>
      setState((s) => ({ ...s, data: updater(s.data) })),
    [],
  );

  return {
    data: state.data,
    error: state.key === key ? state.error : undefined,
    loading: key !== null && state.key !== key,
    reload,
    setData,
  };
}

/** Returns `value` after it has stopped changing for `delay` ms. */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Builds a query string, skipping empty values. */
export function buildQuery(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}
