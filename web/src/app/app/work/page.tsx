"use client";
import Link from "next/link";
import { useState } from "react";
import { Bearing } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Priority, State, Title } from "@/components/ui";
import { useApi } from "@/lib/api";
import { fmtDate, useLang, useText } from "@/lib/lang";

type Row = { id: number; title: string; fault_code: string | null; status: "open" | "in_progress" | "done"; priority: number; opened_at: string; done_at: string | null; machine: string; location: string; assignee: string | null; steps: number; steps_done: number };
export default function Work() {
  const t = useText(), lang = useLang();
  const { data, error, reload } = useApi<Row[]>("/work-orders");
  const [tab, setTab] = useState<"now" | "done">("now");
  if (!data) return <State error={error} retry={reload} />;
  const rows = data.filter((r) => (tab === "done") === (r.status === "done"));
  return (
    <>
      <Title side={<div className="flex rounded-md bg-cabinet-deep p-1" role="group" aria-label={t.orders}>{(["now", "done"] as const).map((k) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-11 rounded px-4 font-semibold ${tab === k ? "bg-plate" : ""}`}>{k === "now" ? t.openCount : t.orderStatus.done} ({data.filter((r) => (k === "done") === (r.status === "done")).length})</button>)}</div>}>{t.orders}</Title>
      {!rows.length && <p className="plate px-6 py-8">{t.noOrders}</p>}
      <ul className="plate divide-y divide-cabinet-deep">{rows.map((r) => (
        <li key={r.id}><Link href={`/app/work/${r.id}`} className="grid grid-cols-[3.2rem_minmax(0,1fr)_auto] items-center gap-x-5 px-4 py-4 hover:bg-reseda-pale/45 sm:px-6 md:grid-cols-[3.2rem_minmax(0,1.6fr)_minmax(0,1fr)_7rem_auto]">
          <span className="text-reseda-deep"><Bearing size={48} total={r.steps || 8} done={r.status === "done" ? r.steps || 8 : r.steps_done} label={r.steps ? `${r.steps_done}/${r.steps}` : t.orderStatus[r.status]} /></span>
          <span className="min-w-0"><span className="block font-head text-[1.25rem] font-bold leading-tight">{r.title}</span><span className="quiet">{r.machine}, {r.location}</span></span>
          <span className="hidden md:block">{r.assignee}<span className="quiet block text-[.95rem]">{fmtDate(r.done_at ?? r.opened_at, lang)}</span></span>
          <span className="hidden md:block"><Priority p={r.priority} /></span><Icon name="next" /></Link></li>))}</ul>
    </>
  );
}
