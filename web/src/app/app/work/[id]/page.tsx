"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { Bearing } from "@/components/brand";
import { Icon, Sign } from "@/components/icons";
import { ManualPane } from "@/components/manual";
import { Warning } from "@/components/answer";
import { Alert, Back, Field, Priority, State, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { fmtDate, useLang, useText } from "@/lib/lang";
import type { Cite, Machine } from "@/lib/types";

type Step = { id: number; ord: number; phase: "lockout" | "repair"; text: string; document_id: number | null; page: number | null; bbox: number[] | null; note: string | null; done_at: string | null; done_by: string | null; document: string | null; revision: string | null; superseded_by: number | null };
type Order = { id: number; title: string; status: "open" | "in_progress" | "done"; priority: number; machine: string; machine_id: number; machine_status: Machine["status"]; model: string; serial: string; location: string; assignee: string | null; creator: string | null; opened_at: string; started_at: string | null; done_at: string | null; cause: string | null; resolution: string | null; parts: string | null; steps: Step[]; question: { id: number; text: string; fault: Cite | null; warnings: Cite[] } | null; note: { id: number; status: string } | null };

export default function WorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useText(), lang = useLang();
  const { data: w, error, reload, setData } = useApi<Order>(`/work-orders/${id}`);
  const [sel, setSel] = useState<number | null>(null);
  const { busy, error: failed, run } = useBusy();
  const lock = useMemo(() => w?.steps.filter((s) => s.phase === "lockout") ?? [], [w]);
  const fix = useMemo(() => w?.steps.filter((s) => s.phase === "repair") ?? [], [w]);
  const secured = lock.every((s) => s.done_at);
  const next = w?.steps.find((s) => !s.done_at && (s.phase === "lockout" || secured));
  useEffect(() => { setSel(next?.id ?? null); }, [next?.id]);
  const doc = w?.steps.find((s) => s.document_id)?.document_id ?? null;
  const size = useApi<{ pages: unknown[] }>(doc ? `/documents/${doc}/size` : null);
  if (!w) return <State error={error} retry={reload} />;
  const cur = w.steps.find((s) => s.id === sel) ?? w.steps[0];
  const done = w.steps.filter((s) => s.done_at).length;
  const closed = w.status === "done";
  const tick = (s: Step, d: boolean, note?: string) => run(async () => setData(await api<Order>(`/work-orders/${id}/steps/${s.id}`, { done: d, note: note ?? null })));
  const minutes = w.started_at && w.done_at ? Math.max(1, Math.round((+new Date(w.done_at) - +new Date(w.started_at)) / 60000)) : null;

  const list = (steps: Step[], open: boolean) => (
    <ol className="space-y-1">{steps.map((s, i) => <StepRow key={s.id} s={s} n={i + 1} open={open && !closed} current={s.id === sel} busy={busy} onSelect={() => setSel(s.id)} onTick={tick} />)}</ol>
  );
  return (
    <div>
      <Back href="/app/work">{t.orders}</Back>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <span className="text-reseda-deep"><Bearing size={112} total={w.steps.length || 8} done={closed ? w.steps.length || 8 : done} label={`${done}/${w.steps.length}`}>{w.steps.length > 0 && <span className="font-head text-[1.1rem] font-bold tracking-tight">{done}/{w.steps.length}</span>}</Bearing></span>
        <div className="min-w-[15rem] flex-1">
          <h1 className="text-[clamp(1.9rem,3.8vw,2.8rem)]">{w.title}</h1>
          <p className="mt-1.5"><Link href={`/app/machines/${w.machine_id}`} className="font-semibold underline underline-offset-4">{w.machine}</Link>, {w.location}</p>
          <p className="quiet">{w.model}, {w.serial}. {t.assignee} {w.assignee}.</p>
        </div>
        <div className="flex items-center gap-3"><Priority p={w.priority} /><span className="font-semibold">{t.orderStatus[w.status]}</span></div>
      </div>
      {w.steps.some((s) => s.superseded_by) && <p className="mb-5 border-l-[6px] border-warn bg-warn-pale px-4 py-3">{t.oldRevision}</p>}
      <Alert>{failed}</Alert>

      {closed && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="plate mb-8 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-3 text-[1.7rem]"><span className="grid size-10 place-items-center rounded-full bg-safe text-white"><Icon name="check" /></span>{t.closed}</h2><button className="btn btn-line no-print" onClick={() => print()}><Icon name="print" />{t.report}</button></div>
          <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            <div><dt className="quiet">{t.causeFound}</dt><dd className="font-medium">{w.cause}</dd></div><div><dt className="quiet">{t.fixDone}</dt><dd className="font-medium">{w.resolution}</dd></div>
            {w.parts && <div><dt className="quiet">{t.partsUsed}</dt><dd className="font-medium">{w.parts}</dd></div>}
            {minutes && <div><dt className="quiet">{t.duration}</dt><dd className="font-medium">{minutes} {t.minutes}, {fmtDate(w.done_at!, lang, true)}</dd></div>}
            {w.creator && <div><dt className="quiet">{t.openedBy}</dt><dd className="font-medium">{w.creator}</dd></div>}
          </dl>
          {w.note?.status === "pending" && <p className="mt-5">{t.noteSent}</p>}
          {w.machine_status !== "running" && <MachineBack id={w.machine_id} onDone={reload} />}
        </motion.section>
      )}

      {w.steps.length > 0 ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)]">
          <div className="space-y-7">
            {w.question?.warnings.map((x) => <Warning key={x.id} c={x} />)}
            {lock.length > 0 && (
              <section aria-labelledby="lock" className="overflow-hidden rounded-lg border-2 border-must bg-plate">
                <h2 id="lock" className="flex items-center gap-4 bg-must px-5 py-3 text-[1.4rem] text-white"><Sign kind="must" size={38} />{t.lockTitle}<span className="ml-auto"><Bearing size={44} total={lock.length} done={lock.filter((s) => s.done_at).length} /></span></h2>
                <div className="p-2.5">{list(lock, true)}</div>
              </section>
            )}
            <section aria-labelledby="fix" className="plate overflow-hidden">
              <div className={`flex items-center gap-4 px-5 py-4 transition-colors duration-500 ${secured ? "bg-safe text-white" : "bg-cabinet-deep"}`} role="status">
                <motion.span key={String(secured)} initial={{ rotate: -18, scale: 0.7 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 340, damping: 14 }}><Icon name={lock.length ? "lock" : "check"} size={30} /></motion.span>
                <p className="leading-snug"><strong className="block">{secured ? (lock.length ? t.locked : t.steps) : t.lockFirst}</strong>{secured && lock.length > 0 && t.lockedText}</p>
              </div>
              <div className={`p-2.5 transition-colors duration-500 ${secured ? "" : "bg-cabinet text-soft [&_[role=checkbox]]:border-cabinet-deep [&_[role=checkbox]]:text-soft"}`}><h2 id="fix" className="px-3 pb-2 pt-3 text-[1.4rem]">{t.steps}</h2>{list(fix, secured)}</div>
            </section>
          </div>
          {cur?.document_id && cur.page && cur.bbox && (
            <div className="no-print sticky top-0 z-20 order-first bg-cabinet pb-2 lg:top-6 lg:order-none">
              <ManualPane doc={cur.document_id} title={cur.document ?? ""} revision={cur.revision ?? ""} pages={size.data?.pages.length ?? cur.page} page={cur.page} active={cur.id} marks={w.steps.filter((s) => s.bbox && s.page && s.document_id === cur.document_id).map((s) => ({ id: s.id, page: s.page!, bbox: s.bbox! }))} href={`/app/documents/${cur.document_id}?page=${cur.page}`} />
            </div>
          )}
        </div>
      ) : !closed && <p className="plate px-6 py-6">{t.noSteps}</p>}
      {!closed && <Finish w={w} ready={done === w.steps.length} left={w.steps.length - done} onDone={setData} />}
    </div>
  );
}

function StepRow({ s, n, open, current, busy, onSelect, onTick }: { s: Step; n: number; open: boolean; current: boolean; busy: boolean; onSelect: () => void; onTick: (s: Step, d: boolean, note?: string) => Promise<void> }) {
  const t = useText();
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState(s.note ?? "");
  const done = !!s.done_at;
  return (
    <li className={`rounded-md transition-colors ${current && open ? "bg-warn-pale" : ""}`}>
      <div className="flex items-start gap-4 px-3 py-3">
        <button type="button" role="checkbox" aria-checked={done} aria-label={`${t.markDone} : ${s.text}`} disabled={!open || busy} onClick={() => void onTick(s, !done)} className={`grid size-12 shrink-0 place-items-center rounded-full border-[3px] font-head text-[1.15rem] font-bold transition-colors disabled:cursor-not-allowed ${done ? "border-safe bg-safe text-white" : "border-reseda bg-plate text-reseda-deep enabled:hover:bg-reseda-pale"}`}>
          <AnimatePresence mode="wait" initial={false}>{done ? <motion.span key="d" initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}><Icon name="check" size={26} /></motion.span> : <span key="n">{n}</span>}</AnimatePresence>
        </button>
        <div className="min-w-0 flex-1 pt-1.5">
          <button type="button" onClick={onSelect} className={`block w-full text-left ${done ? "text-soft" : current && open ? "text-[1.1rem] font-semibold" : ""}`}>{s.text}</button>
          <p className="quiet mt-0.5 text-[.92rem]">{s.page && <>{t.page} {s.page}</>}{done && s.done_by && <>. {t.doneBy} {s.done_by}</>}</p>
          {s.note && !writing && <p className="mt-2 border-l-4 border-reseda pl-3">{s.note}</p>}
          {open && (current || writing) && (writing ? (
            <form className="no-print mt-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void onTick(s, done, note).then(() => setWriting(false)); }}>
              <input className="field min-w-[12rem] flex-1" aria-label={t.addNote} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePlaceholder} maxLength={1000} autoFocus /><button className="btn btn-main" disabled={busy}>{t.save}</button></form>
          ) : <button type="button" onClick={() => setWriting(true)} className="no-print mt-1 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"><Icon name="note" size={18} />{t.addNote}</button>)}
        </div>
      </div>
    </li>
  );
}

function Finish({ w, ready, left, onDone }: { w: Order; ready: boolean; left: number; onDone: (w: Order) => void }) {
  const t = useText();
  const { busy, error, run } = useBusy();
  return (
    <section aria-labelledby="finish" className="plate no-print mt-8 p-6 sm:p-8">
      <h2 id="finish" className="text-[1.6rem]">{t.finish}</h2><p className="mt-1">{t.finishText}{!ready && <strong> {t.stepsLeft(left)}.</strong>}</p>
      <form className="mt-5 grid gap-5 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(async () => { onDone(await api<Order>(`/work-orders/${w.id}/close`, { cause: f.get("cause"), resolution: f.get("resolution"), parts: f.get("parts") ?? "", share: f.get("share") === "on" })); scrollTo({ top: 0, behavior: "smooth" }); }); }}>
        <Field label={t.causeFound}>{(id) => <textarea id={id} name="cause" className="field" rows={3} required minLength={3} maxLength={2000} defaultValue={w.question?.fault?.data?.cause} />}</Field>
        <Field label={t.fixDone}>{(id) => <textarea id={id} name="resolution" className="field" rows={3} required minLength={3} maxLength={2000} defaultValue={w.steps.length ? w.title : ""} />}</Field>
        <Field label={t.partsUsed}>{(id) => <input id={id} name="parts" className="field" maxLength={500} />}</Field>
        <label className="flex cursor-pointer items-start gap-3 self-end pb-2"><input type="checkbox" name="share" className="mt-1 size-6 accent-reseda-deep" /><span><span className="font-medium">{t.share}</span><span className="quiet block text-[.95rem]">{t.shareText}</span></span></label>
        <div className="md:col-span-2"><Alert>{error}</Alert><button className="btn btn-main mt-2" disabled={busy}><Icon name="check" />{t.finish}</button></div>
      </form>
    </section>
  );
}
function MachineBack({ id, onDone }: { id: number; onDone: () => void }) {
  const t = useText(); const { busy, run } = useBusy();
  return <button className="btn btn-main no-print mt-6" disabled={busy} onClick={() => run(async () => { await api(`/machines/${id}/status`, { status: "running" }); onDone(); })}>{t.machineBack}</button>;
}
