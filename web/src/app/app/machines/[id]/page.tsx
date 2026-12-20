"use client";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { AskPanel } from "@/components/ask";
import { PARTS_LIST, type PartId } from "@/lib/parts";
import { Icon } from "@/components/icons";
import { Dialog } from "@/components/manual";
import { Alert, Back, Lamp, State, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { fmtDate, useLang, useText } from "@/lib/lang";
import type { Cite, Machine, Question, SectionRef } from "@/lib/types";
import { canRun3D } from "@/lib/webgl";

const Drive = dynamic(() => import("@/components/drive"), { ssr: false });
type Detail = Machine & {
  documents: { id: number; title: string; lang: string; revision: string; pages: number; status: string; superseded_by: number | null }[];
  orders: { id: number; title: string; fault_code: string | null; status: string; opened_at: string; done_at: string | null; cause: string | null; resolution: string | null; assignee: string | null }[];
  codes: { code: string; meaning: string; page: number; document_id: number }[]; sections: (SectionRef & { id: number; steps: number })[]; parts: Cite[];
};

export default function MachinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useText(), lang = useLang(), router = useRouter();
  const { data: m, error, reload, setData } = useApi<Detail>(`/machines/${id}`);
  const [qr, setQr] = useState(false);
  const { busy, error: failed, run } = useBusy();
  if (!m) return <State error={error} retry={reload} />;
  const ask = (text: string) => run(async () => { const q = await api<Question>("/ask", { machine_id: m.id, text, lang }); router.push(`/app/answers/${q.id}`); });
  return (
    <div className="space-y-11">
      <div>
        <Back href="/app">{t.machines}</Back>
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <h1 className="text-[clamp(2.1rem,4.6vw,3.3rem)]">{m.name}</h1>
            <p className="mt-1.5 text-[1.1rem]">{m.model}, {m.location}</p><p className="quiet">{t.serial} {m.serial}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <fieldset className="flex flex-wrap gap-2" disabled={busy}><legend className="sr-only">{t.setStatus}</legend>
                {(["running", "watch", "stopped"] as const).map((s) => (
                  <button key={s} aria-pressed={m.status === s} onClick={() => run(async () => { await api(`/machines/${m.id}/status`, { status: s }); setData({ ...m, status: s }); })} className={`min-h-12 rounded-md border-2 px-4 ${m.status === s ? "border-ink bg-plate" : "border-transparent opacity-65 hover:border-cabinet-deep hover:opacity-100"}`}><Lamp status={s} /></button>
                ))}
              </fieldset>
              <button className="btn btn-line" onClick={() => setQr(true)}><Icon name="qr" />{t.plate}</button>
            </div>
          </div>
          {m.image && <Image src={m.image} alt="" width={420} height={315} className="hidden rounded-lg mix-blend-multiply md:block" priority />}
        </div>
      </div>
      <AskPanel fixed={m.id} compact />
      <Alert>{failed}</Alert>
      {m.model === "CB-400" && <DriveUnit parts={m.parts} onAsk={ask} busy={busy} />}
      <div className="grid gap-11 lg:grid-cols-2">
        <section aria-labelledby="codes"><h2 id="codes" className="mb-3 text-[1.6rem]">{t.codes}</h2>
          {m.codes.length ? <ul className="plate divide-y divide-cabinet-deep">{m.codes.map((c) => <li key={c.code}><button disabled={busy} onClick={() => ask(c.code)} className="flex min-h-14 w-full items-center gap-4 px-4 py-2 text-left hover:bg-reseda-pale/45"><span className="w-14 font-head text-[1.25rem] font-bold">{c.code}</span><span className="flex-1">{c.meaning}</span><Icon name="next" size={18} /></button></li>)}</ul> : <p className="quiet">{t.noDocs}</p>}
        </section>
        <section aria-labelledby="chapters"><h2 id="chapters" className="mb-3 text-[1.6rem]">{t.chapters}</h2>
          {m.sections.some((s) => s.steps) ? <ul className="plate divide-y divide-cabinet-deep">{m.sections.filter((s) => s.steps).map((s) => <li key={s.id}><Link href={`/app/documents/${s.document_id}?page=${s.page}`} className="flex min-h-14 items-center gap-4 px-4 py-2 hover:bg-reseda-pale/45"><span className="w-14 font-head text-[1.15rem] font-bold text-reseda-deep">{s.no}</span><span className="flex-1">{s.title}</span><span className="quiet text-[.95rem]">{t.page} {s.page}</span></Link></li>)}</ul> : <p className="quiet">{t.noDocs}</p>}
          <h2 className="mb-3 mt-9 text-[1.6rem]">{t.documents}</h2>
          <ul className="space-y-2">{m.documents.map((d) => <li key={d.id}><Link href={`/app/documents/${d.id}`} className={`flex min-h-12 items-center gap-3 rounded-md px-1 hover:underline ${d.superseded_by ? "opacity-60" : ""}`}><Icon name="book" className="text-reseda" /><span className="font-medium">{d.title}</span><span className="quiet">{t.langs[d.lang]}, {t.rev} {d.revision}{d.superseded_by ? `, ${t.replaced.toLowerCase()}` : ""}</span></Link></li>)}</ul>
        </section>
      </div>
      <section aria-labelledby="history"><h2 id="history" className="mb-4 text-[1.6rem]">{t.history}</h2>
        {m.orders.length ? (
          <ol className="plate divide-y divide-cabinet-deep">{m.orders.slice(0, 12).map((o) => (
            <li key={o.id}><Link href={`/app/work/${o.id}`} className="grid gap-x-6 gap-y-1 px-5 py-3.5 hover:bg-reseda-pale/45 md:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1.4fr)]">
              <span className="quiet">{fmtDate(o.done_at ?? o.opened_at, lang)}</span><span className="font-semibold">{o.fault_code && `${o.fault_code}, `}{o.title}</span><span>{o.status === "done" ? o.resolution : t.orderStatus[o.status]}</span></Link></li>))}</ol>
        ) : <p className="quiet">{t.noHistory}</p>}
      </section>
      <Dialog open={qr} onClose={() => setQr(false)} title={t.plate}>
        <p className="no-print">{t.plateText}</p>
        <div className="mx-auto mt-5 w-64 rounded-lg border-[3px] border-ink bg-white p-4 text-center" id="plate">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/machines/${m.id}/qr.svg`} alt={`QR ${m.name}`} className="w-full" /><p className="mt-2 font-head text-xl font-bold leading-tight">{m.name}</p><p>{m.serial}</p>
        </div>
        <button className="btn btn-main no-print mt-6 w-full" onClick={() => printPlate()}><Icon name="print" />{t.printPlate}</button>
      </Dialog>
    </div>
  );
}

function printPlate() {
  const el = document.getElementById("plate");
  if (!el) return;
  const copy = el.cloneNode(true) as HTMLElement;
  copy.id = "plate-print";
  document.body.append(copy); document.body.classList.add("printing-plate");
  window.print();
  copy.remove(); document.body.classList.remove("printing-plate");
}

function DriveUnit({ parts, onAsk, busy }: { parts: Cite[]; onAsk: (q: string) => void; busy: boolean }) {
  const t = useText();
  const [apart, setApart] = useState(false);
  const [sel, setSel] = useState<PartId>("bearing");
  const [ok, setOk] = useState<boolean | null>(null);
  const open = useRef(0), hot = useRef(0);
  useEffect(() => setOk(canRun3D()), []);
  useEffect(() => { open.current = apart ? 1 : 0; }, [apart]);
  const p = PARTS_LIST.find((x) => x.id === sel)!;
  const ref = parts.find((x) => x.text.startsWith(`${p.no}: `));
  return (
    <section aria-labelledby="drive" className="overflow-hidden rounded-lg bg-reseda-pale">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-7"><div><h2 id="drive" className="text-[1.6rem]">{t.driveTitle}</h2><p>{t.driveHint}</p></div><button className="btn btn-main" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? t.assemble : t.explode}</button></div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="h-[16rem] sm:h-[22rem] lg:h-[27rem]">{ok ? <Drive open={open} hot={hot} active={sel} onPick={(x) => setSel(x)} orbit fit={10} /> : ok === false ? <Image src="/img/conveyor.webp" alt="" width={800} height={600} className="h-full w-full object-contain" /> : null}</div>
        <div className="flex flex-col gap-4 p-5 sm:px-7 lg:pl-0">
          <div className="flex flex-wrap gap-1.5 lg:flex-col" role="group" aria-label={t.driveTitle}>{PARTS_LIST.map((x) => <button key={x.id} aria-pressed={x.id === sel} onClick={() => setSel(x.id)} className={`flex min-h-11 items-center gap-2.5 rounded-md px-3 text-left font-medium ${x.id === sel ? "bg-reseda-deep text-white" : "hover:bg-white/60"}`}><span className="w-4 font-head font-bold">{x.no}</span>{t.parts[x.id]}</button>)}</div>
          <AnimatePresence mode="wait"><motion.div key={sel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {ref && <p><span className="quiet">{t.partNo}</span> <strong>{ref.data?.cells?.[2]?.[1]}</strong></p>}
            <button className="btn btn-line mt-2 w-full" disabled={busy} onClick={() => onAsk(t.partQuery[sel])}><Icon name="search" />{t.aboutPart}</button>
          </motion.div></AnimatePresence>
        </div>
      </div>
    </section>
  );
}
