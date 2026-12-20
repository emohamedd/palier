"use client";
import { useId, useState } from "react";
import { useErr, useText } from "@/lib/lang";
import type { Machine } from "@/lib/types";
import { Loading } from "./brand";
import { Icon } from "./icons";

export function State({ error, retry }: { error: unknown; retry?: () => void }) {
  const t = useText(), err = useErr();
  if (!error) return <Loading label={t.loading} />;
  return <div role="alert" className="my-6 border-l-[6px] border-stop bg-stop-pale px-5 py-4"><p className="font-medium">{err(error)}</p>{retry && <button className="btn btn-line mt-3" onClick={retry}>{t.retry}</button>}</div>;
}
export function Alert({ children }: { children: React.ReactNode }) { return children ? <p role="alert" className="border-l-[6px] border-stop bg-stop-pale px-4 py-3">{children}</p> : null; }

/** A signal lamp: colour, shape and word, so it never relies on colour alone. */
export function Lamp({ status, big }: { status: Machine["status"]; big?: boolean }) {
  const t = useText();
  const c = { running: "bg-safe", watch: "bg-warn", stopped: "bg-stop" }[status];
  const shape = { running: "rounded-full", watch: "rotate-45 rounded-[2px] scale-90", stopped: "rounded-[2px]" }[status];
  return <span className={`inline-flex items-center gap-2.5 font-semibold ${big ? "text-[1.15rem]" : ""}`}><span className={`size-3.5 border-2 border-ink/75 ${shape} ${c}`} aria-hidden="true" />{t.status[status]}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>{children(id)}{hint && <p className="quiet mt-1 text-[.92rem]">{hint}</p>}</div>;
}
export function Title({ children, side, intro }: { children: React.ReactNode; side?: React.ReactNode; intro?: string }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[clamp(2rem,4vw,2.9rem)]">{children}</h1>{intro && <p className="mt-2 max-w-[44rem]">{intro}</p>}</div>{side}</div>;
}
export function Priority({ p }: { p: number }) {
  const t = useText();
  return <span className={`inline-block rounded px-2 py-0.5 text-[.92rem] font-semibold ${p === 1 ? "bg-stop text-white" : p === 2 ? "bg-cabinet-deep" : "border border-cabinet-deep"}`}>{t.priorities[p]}</span>;
}
export function Back({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="no-print -ml-1 mb-3 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"><Icon name="back" size={20} />{children}</a>;
}
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const err = useErr();
  const run = async (f: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true); setError(null);
    try { await f(); } catch (e) { setError(err(e)); } finally { setBusy(false); }
  };
  return { busy, error, run, setError };
}
