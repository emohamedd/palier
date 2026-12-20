"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bearing } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Dialog } from "@/components/manual";
import { Alert, Field, State, Title, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useText, useUser } from "@/lib/lang";

type Row = { id: number; model: string; title: string; lang: string; revision: string; pages: number; ocr_pages: number; status: "processing" | "ready" | "failed"; error: string | null; superseded_by: number | null; passages: number; faults: number };
export default function Documents() {
  const t = useText(), { user } = useUser();
  const { data, error, reload } = useApi<Row[]>("/documents");
  const [add, setAdd] = useState(false);
  const [gone, setGone] = useState<Row | null>(null);
  const { busy, error: failed, run } = useBusy();
  const waiting = data?.some((d) => d.status === "processing");
  useEffect(() => { if (!waiting) return; const i = setInterval(() => void reload(), 1500); return () => clearInterval(i); }, [waiting, reload]);
  if (!data) return <State error={error} retry={reload} />;
  const models = [...new Set(data.map((d) => d.model))];
  const boss = user.role === "manager";
  return (
    <>
      <Title intro={t.manualsIntro} side={boss && <button className="btn btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.addManual}</button>}>{t.manuals}</Title>
      {!data.length && <p className="plate px-6 py-8">{t.noManuals}</p>}
      <div className="space-y-9">{models.map((m) => (
        <section key={m} aria-label={m}><h2 className="mb-3 text-[1.5rem]">{m}</h2>
          <ul className="plate divide-y divide-cabinet-deep">{data.filter((d) => d.model === m).map((d) => (
            <li key={d.id} className="flex items-center gap-3 pr-3"><Link href={`/app/documents/${d.id}`} className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3.5 hover:bg-reseda-pale/45 sm:px-6">
              {d.status === "processing" ? <span className="text-reseda"><Bearing size={30} total={8} done={8} spin /></span> : <Icon name="book" size={28} className={d.superseded_by ? "opacity-50" : "text-reseda"} />}
              <span className="min-w-0 leading-snug"><span className={`block font-semibold ${d.superseded_by ? "text-soft" : ""}`}>{d.title}</span>
                <span className="quiet">{t.langs[d.lang]}, {t.rev} {d.revision}. {d.status === "processing" ? t.reading : d.status === "failed" ? <strong className="text-stop">{t.failed[(d.error ?? "").split(":")[0]] ?? t.failed.unreadable}</strong> : `${d.pages} pages, ${d.passages} ${t.passages}, ${d.faults} ${t.faults}.`}{d.ocr_pages > 0 && ` ${d.ocr_pages} ${t.scanned}.`}</span></span>
              {d.superseded_by && <span className="ml-auto shrink-0 rounded border border-cabinet-deep px-2 py-0.5 text-[.92rem]">{t.replaced}</span>}</Link>
              {d.status === "ready" && <a href={`/api/documents/${d.id}/file?download=true`} aria-label={`${t.download} ${d.title}`} title={t.download} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-cabinet"><Icon name="download" /></a>}
              {boss && <button onClick={() => setGone(d)} aria-label={`${t.remove} ${d.title}`} title={t.remove} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-cabinet"><Icon name="close" size={20} /></button>}
            </li>))}</ul></section>))}</div>
      <Upload open={add} models={models} onClose={() => setAdd(false)} onDone={() => { setAdd(false); void reload(); }} />
      <Dialog open={!!gone} onClose={() => setGone(null)} title={t.remove}><p><strong>{gone?.title}, {t.rev} {gone?.revision}.</strong> {t.removeAsk}</p><div className="mt-5"><Alert>{failed}</Alert></div><div className="mt-5 flex gap-3"><button className="btn btn-stop" disabled={busy} onClick={() => run(async () => { await api(`/documents/${gone!.id}`, undefined, "DELETE"); setGone(null); await reload(); })}>{t.remove}</button><button className="btn btn-line" onClick={() => setGone(null)}>{t.cancel}</button></div></Dialog>
    </>
  );
}
function Upload({ open, onClose, onDone, models }: { open: boolean; onClose: () => void; onDone: () => void; models: string[] }) {
  const t = useText();
  const { busy, error, run } = useBusy();
  const machines = useApi<{ model: string }[]>(open ? "/machines" : null);
  const [name, setName] = useState("");
  const all = [...new Set([...models, ...(machines.data ?? []).map((m) => m.model)])];
  return (
    <Dialog open={open} onClose={onClose} title={t.addManual}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(async () => { await api("/documents", f); setName(""); onDone(); }); }}>
        <Field label={t.manualFile}>{(id) => <div className="relative"><input id={id} type="file" name="file" accept="application/pdf,.pdf" required onChange={(e) => setName(e.target.files?.[0]?.name ?? "")} className="peer absolute inset-0 z-10 cursor-pointer opacity-0" /><div className="flex min-h-20 items-center justify-center gap-3 rounded-md border-2 border-dashed border-[#8f9a92] px-4 text-center font-medium peer-hover:bg-cabinet peer-focus-visible:outline-3 peer-focus-visible:outline-must"><Icon name="book" />{name || t.chooseFile}</div></div>}</Field>
        <Field label={t.model}>{(id) => <><input id={id} name="model" list="models" className="field" required maxLength={60} /><datalist id="models">{all.map((m) => <option key={m} value={m} />)}</datalist></>}</Field>
        <Field label={t.title}>{(id) => <input id={id} name="title" className="field" required minLength={2} maxLength={160} />}</Field>
        <div className="grid grid-cols-2 gap-4"><Field label={t.manualLang}>{(id) => <select id={id} name="lang" className="field">{Object.entries(t.langs).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field><Field label={t.revision}>{(id) => <input id={id} name="revision" className="field" defaultValue="A" maxLength={20} />}</Field></div>
        <Alert>{error}</Alert><button className="btn btn-main w-full" disabled={busy}>{busy && <Bearing size={24} total={8} done={8} spin />}{t.addManual}</button>
      </form>
    </Dialog>
  );
}
