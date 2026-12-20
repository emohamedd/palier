"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

export async function api<T = unknown>(path: string, body?: unknown, method?: string): Promise<T> {
  const form = body instanceof FormData;
  let r: Response;
  try {
    r = await fetch(`/api${path}`, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: body !== undefined && !form ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "offline");
  }
  if (!r.ok) {
    let code = r.status >= 500 ? "server" : "unknown";
    try { const d = (await r.json()).detail; code = typeof d === "string" ? d : "invalid"; } catch { /* keep code */ }
    if (r.status === 401 && code === "sign_in_required" && !location.pathname.startsWith("/login")) {
      location.assign(`/login?next=${encodeURIComponent(location.pathname)}`);
    }
    throw new ApiError(r.status, code);
  }
  return r.json() as Promise<T>;
}

/** Loads once, and again when reload() is called. Ignores answers that arrive too late. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const turn = useRef(0);
  const reload = useCallback(async () => {
    if (!path) return;
    const t = ++turn.current;
    try {
      const d = await api<T>(path);
      if (t === turn.current) { setData(d); setError(null); }
    } catch (e) {
      if (t === turn.current) setError(e as ApiError);
    }
  }, [path]);
  useEffect(() => { void reload(); return () => { turn.current++; }; }, [reload]);
  return { data, error, reload, setData };
}
