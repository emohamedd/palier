"use client";
import Link from "next/link";
import { useState } from "react";
import { Balls } from "@/components/landing";
import { State, Title } from "@/components/ui";
import { useApi } from "@/lib/api";
import { fmtDate, useLang, useText } from "@/lib/lang";
import type { Quality } from "@/lib/types";

type Data = {
  totals: { open_orders: number; stopped: number; median_minutes: number | null; questions: number; answered: number };
  weeks: { week: string; repairs: number; minutes: number | null }[]; recurring: { machine_id: number; machine: string; code: string; times: number }[];
  gaps: { id: number; text: string; created_at: string; escalated: boolean; machine: string; asked_by: string | null }[]; marked_wrong: { id: number; text: string; machine: string }[];
  quality: Quality | null; audit: { action: string; detail: string | null; created_at: string; name: string | null }[];
};
export default function Insights() {
  const t = useText(), lang = useLang();
  const { data: d, error, reload } = useApi<Data>("/insights");
  if (!d) return <State error={error} retry={reload} />;
  const k = d.totals, r = d.quality?.result;
  return (
    <div className="space-y-12">
      <div><Title>{t.followup}</Title>
        <dl className="plate grid grid-cols-2 lg:grid-cols-4">{([[t.stopped, k.stopped], [t.openCount, k.open_orders], [t.repairTime, k.median_minutes === null ? "0" : `${k.median_minutes} ${t.minutes}`], [t.answered, k.questions ? `${k.answered}/${k.questions}` : "0"]] as const).map(([l, v], i) => <div key={l} className={`flex flex-col justify-between gap-3 p-5 sm:p-6 ${i % 2 ? "border-l border-cabinet-deep" : ""} ${i > 1 ? "border-t border-cabinet-deep lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}><dt className="leading-tight">{l}</dt><dd className="font-head text-[2.2rem] font-bold leading-none">{v}</dd></div>)}</dl></div>
      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]"><Weeks weeks={d.weeks} />
        <section aria-labelledby="rec"><h2 id="rec" className="mb-4 text-[1.5rem]">{t.recurring}</h2><ul className="plate divide-y divide-cabinet-deep">{d.recurring.map((x) => <li key={x.machine + x.code}><Link href={`/app/machines/${x.machine_id}`} className="flex min-h-14 items-center gap-4 px-5 hover:bg-reseda-pale/45"><span className="w-12 font-head text-xl font-bold">{x.code}</span><span className="flex-1">{x.machine}</span><span><strong>{x.times}</strong> {t.times}</span></Link></li>)}</ul></section></div>
      <section aria-labelledby="gaps"><h2 id="gaps" className="text-[1.5rem]">{t.gaps}</h2><p className="mb-4 mt-1">{t.gapsText}</p>
        {d.gaps.length ? <ul className="plate divide-y divide-cabinet-deep">{d.gaps.map((g) => <li key={g.id}><Link href={`/app/answers/${g.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3.5 hover:bg-reseda-pale/45"><span className="min-w-[12rem] flex-1 font-semibold">{g.text}</span><span className="quiet">{g.machine}, {g.asked_by && `${t.asked} ${g.asked_by}, `}{fmtDate(g.created_at, lang)}</span>{g.escalated && <span className="rounded bg-warn px-2 py-0.5 text-[.92rem] font-semibold">{t.escalated}</span>}</Link></li>)}</ul> : <p className="plate px-5 py-5">{t.noGaps}</p>}</section>
      {d.marked_wrong.length > 0 && <section aria-labelledby="wrong"><h2 id="wrong" className="mb-4 text-[1.5rem]">{t.markedWrong}</h2><ul className="plate divide-y divide-cabinet-deep">{d.marked_wrong.map((g) => <li key={g.id}><Link href={`/app/answers/${g.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 px-5 py-2 hover:bg-reseda-pale/45"><span className="font-semibold">{g.text}</span><span className="quiet">{g.machine}</span></Link></li>)}</ul></section>}
      {r && <section aria-labelledby="qual"><h2 id="qual" className="text-[1.5rem]">{t.qualityTitle}, {r.right}/{r.total}</h2><p className="mb-5 mt-1">{t.qualityText}</p><Balls items={r.items} lang={lang} /></section>}
      <section aria-labelledby="audit"><h2 id="audit" className="mb-4 text-[1.5rem]">{t.audit}</h2><ul className="plate divide-y divide-cabinet-deep">{d.audit.map((a, i) => <li key={i} className="grid gap-x-5 px-5 py-2.5 sm:grid-cols-[12rem_1fr_1fr]"><span className="quiet">{fmtDate(a.created_at, lang, true)}</span><span className="font-medium">{t.auditAction[a.action] ?? a.action}</span><span>{a.name}</span></li>)}</ul></section>
    </div>
  );
}
function Weeks({ weeks }: { weeks: Data["weeks"] }) {
  const t = useText(), lang = useLang();
  const [on, setOn] = useState(weeks.length - 2);
  const max = Math.max(1, ...weeks.map((w) => w.repairs));
  const day = (w: string) => new Date(w + "T12:00").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short" });
  const c = weeks[on];
  return (
    <section aria-labelledby="weeks"><h2 id="weeks" className="text-[1.5rem]">{t.perWeek}</h2>
      <p className="mb-4 mt-1" aria-live="polite">{day(c.week)} : <strong>{c.repairs}</strong>{c.minutes ? `, ${t.avgMinutes.toLowerCase()} ${c.minutes} ${t.minutes}` : ""}</p>
      <div className="plate px-4 pb-3 pt-6 sm:px-6"><div className="flex h-44 items-end gap-1.5 border-b-2 border-ink sm:gap-2.5">{weeks.map((w, i) => (
        <button key={w.week} onClick={() => setOn(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }} onFocus={() => setOn(i)} aria-label={`${day(w.week)}, ${w.repairs}`} className="flex h-full flex-1 flex-col items-center justify-end"><span className={`mb-1 text-[.9rem] font-semibold ${i === on ? "" : "text-soft"}`}>{w.repairs || ""}</span><span className={`w-full max-w-10 rounded-t ${i === on ? "bg-reseda-deep" : "bg-reseda"}`} style={{ height: `${(w.repairs / max) * 80}%`, minHeight: w.repairs ? 4 : 0 }} /></button>))}</div>
        <div className="mt-2 flex justify-between text-[.9rem]"><span>{day(weeks[0].week)}</span><span>{day(weeks[weeks.length - 1].week)}</span></div></div></section>
  );
}
