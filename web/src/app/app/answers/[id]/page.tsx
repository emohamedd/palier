"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { AnswerView } from "@/components/answer";
import { AskPanel } from "@/components/ask";
import { Bearing } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Dialog } from "@/components/manual";
import { Alert, Back, Field, State, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { fmtDate, useLang, useText, useUser } from "@/lib/lang";
import type { Question } from "@/lib/types";
import { NoteForm } from "@/components/note-form";

type Summary = { text?: string; model?: string; rejected?: string } | null;

export default function AnswerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useText(), lang = useLang(), router = useRouter();
  const { data: q, error, reload, setData } = useApi<Question>(`/questions/${id}`);
  const [order, setOrder] = useState(false), [note, setNote] = useState(false), [sent, setSent] = useState(false), [again, setAgain] = useState(false);
  const [sum, setSum] = useState<Summary>(null);
  const { error: failed, run, busy } = useBusy();
  useEffect(() => {
    let live = true;
    void api<{ language_model: string | null }>("/health").then((h) => (h.language_model ? api<Summary>(`/questions/${id}/summary`, {}) : null)).then((s) => { if (live) setSum(s); }).catch(() => {});
    return () => { live = false; };
  }, [id]);
  if (!q) return <State error={error} retry={reload} />;
  const a = q.answer, m = a.machine;
  const foreign = a.documents[0] && a.documents[0].lang !== lang ? a.documents[0].lang : null;
  const rate = (v: number) => run(async () => { await api(`/questions/${id}/feedback`, { value: v }); setData({ ...q, feedback: v }); });
  const closest = a.closest.length > 0 && (
    <ul className="mt-3 space-y-1.5">{a.closest.map((c) => <li key={`${c.document_id}-${c.no}`}><Link href={`/app/documents/${c.document_id}?page=${c.page}`} className="flex min-h-12 items-center justify-between gap-4 rounded-md border border-cabinet-deep bg-plate px-4 font-medium hover:border-ink"><span>{c.no} {c.title}</span><span className="quiet shrink-0">{t.page} {c.page}</span></Link></li>)}</ul>
  );
  const title = a.procedure?.title ?? a.fault?.data?.meaning ?? q.text;

  return (
    <div>
      <Back href={`/app/machines/${m.id}`}>{m.name}</Back>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(1.7rem,3.4vw,2.4rem)]"><span className="quiet block text-base font-medium tracking-normal" style={{ fontFamily: "var(--font-sans)" }}>{t.yourQuestion}</span>{q.text}</h1>
        <button className="btn btn-line" onClick={() => setAgain(!again)} aria-expanded={again}><Icon name="search" />{t.reword}</button>
      </div>
      {again && <div className="mb-8"><AskPanel fixed={m.id} initial={q.text} compact /></div>}
      {foreign && <p className="mb-5 border-l-[6px] border-must bg-must-pale px-4 py-3">{t.foreign} {t.langs[foreign]}.</p>}

      {a.outcome === "none" ? (
        <div className="plate grid gap-10 p-6 sm:p-9 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <Bearing size={76} total={8} done={0} tone="#5f7150" />
            <h2 className="mt-5 text-[clamp(1.8rem,3vw,2.3rem)]">{t.none[a.reason ?? "not_covered"]}</h2>
            <p className="mt-3 text-[1.1rem]">{t.noneText[a.reason ?? "not_covered"]}</p>
            {a.known_codes && <div className="mt-4 flex flex-wrap gap-2">{a.known_codes.map((c) => <button key={c} disabled={busy} onClick={() => run(async () => { const n = await api<Question>("/ask", { machine_id: m.id, text: c, lang }); router.push(`/app/answers/${n.id}`); })} className="min-h-12 rounded-md border-2 border-reseda px-4 font-head text-lg font-bold hover:bg-reseda-pale">{c}</button>)}</div>}
            <div className="mt-7 flex flex-col items-start gap-3">
              {q.escalated ? <p className="inline-flex items-center gap-2 font-semibold text-safe"><Icon name="check" />{t.escalated}</p> : <button className="btn btn-main" disabled={busy} onClick={() => run(async () => { await api(`/questions/${id}/escalate`, {}); setData({ ...q, escalated: true }); })}>{t.escalate}</button>}
              {sent ? <p role="status" className="font-semibold text-safe">{t.noteSent}</p> : <button className="btn btn-line" onClick={() => setNote(true)}><Icon name="note" />{t.writeNote}</button>}
            </div>
          </div>
          <div>{a.closest.length > 0 && <><h3 className="text-[1.2rem]">{t.otherSections}</h3>{closest}</>}<Workshop q={q} /></div>
        </div>
      ) : (
        <div className="plate p-5 sm:p-8">
          <AnswerView q={q}
            actions={<div className="flex flex-wrap items-center gap-3">
              {q.work_order_id ? <Link href={`/app/work/${q.work_order_id}`} className="btn btn-main"><Icon name="wrench" />{t.seeOrder}</Link> : <button className="btn btn-main" onClick={() => setOrder(true)}><Icon name="wrench" />{t.createOrder}</button>}
            </div>}
            after={<>
              {sum?.text && <section className="rounded-md border border-cabinet-deep px-5 py-4"><h3 className="text-[1.1rem]">{t.aiSummary}</h3><p className="mt-2">{sum.text}</p><p className="quiet mt-2 text-[.92rem]">{t.aiSummaryText} {sum.model}</p></section>}
              <Workshop q={q} />
              <div className="border-t border-cabinet-deep pt-5">
                {q.feedback === 1 ? <p role="status" className="font-medium text-safe">{t.thanks}</p> : q.feedback === -1 ? <div role="status"><p className="font-medium">{t.wrongThanks}</p>{closest}</div> : (
                  <div className="flex flex-wrap gap-3"><button className="btn btn-line" disabled={busy} onClick={() => rate(1)}><Icon name="up" />{t.useful}</button><button className="btn btn-line" disabled={busy} onClick={() => rate(-1)}><Icon name="up" className="rotate-180" />{t.wrong}</button></div>
                )}
              </div>
            </>} />
        </div>
      )}
      <div className="mt-4"><Alert>{failed}</Alert></div>
      <NewOrder open={order} onClose={() => setOrder(false)} machine={m.id} question={Number(id)} title={a.fault?.code ? `${a.fault.code}, ${title}` : title} />
      <Dialog open={note} onClose={() => setNote(false)} title={t.addNoteTitle}><NoteForm model={m.model} symptom={q.text} question={Number(id)} onDone={() => { setNote(false); setSent(true); }} /></Dialog>
    </div>
  );
}

function Workshop({ q }: { q: Question }) {
  const t = useText(), lang = useLang();
  if (!q.answer.notes.length) return null;
  return (
    <section className="mt-7">
      <h3 className="text-[1.25rem]">{t.fromWorkshop}</h3>
      {q.answer.notes.map((n) => (
        <div key={n.id} className="mt-3 bg-[#fffdf2] bg-[linear-gradient(#eef2f0_1px,transparent_1px),linear-gradient(90deg,#eef2f0_1px,transparent_1px)] bg-[size:22px_22px] px-5 py-4">
          <p className="font-head text-[1.15rem] font-bold">{n.title}</p><p className="mt-1">{n.fix}</p>
          <p className="quiet mt-2 text-[.92rem]">{n.author}. {n.reviewer && n.reviewed_at && `${t.approvedBy} ${n.reviewer}, ${fmtDate(n.reviewed_at, lang)}`}</p>
        </div>
      ))}
    </section>
  );
}

function NewOrder({ open, onClose, machine, question, title }: { open: boolean; onClose: () => void; machine: number; question: number; title: string }) {
  const t = useText(), router = useRouter();
  const people = useApi<{ id: number; name: string }[]>(open ? "/people" : null);
  const { busy, error, run } = useBusy();
  return (
    <Dialog open={open} onClose={onClose} title={t.newOrder}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(async () => {
        const w = await api<{ id: number }>("/work-orders", { machine_id: machine, question_id: question, title: f.get("title"), priority: Number(f.get("priority")), assignee_id: Number(f.get("assignee")) || null });
        router.push(`/app/work/${w.id}`); }); }}>
        <Field label={t.title}>{(id) => <input id={id} name="title" className="field" defaultValue={title.slice(0, 160)} required minLength={3} maxLength={160} />}</Field>
        <fieldset><legend className="mb-1.5 font-medium">{t.priority}</legend><div className="grid grid-cols-3 gap-2">{[1, 2, 3].map((p) => <label key={p} className="flex min-h-12 cursor-pointer items-center justify-center rounded-md border-[1.5px] border-[#8f9a92] font-semibold has-checked:border-reseda-deep has-checked:bg-reseda-deep has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-must"><input type="radio" name="priority" value={p} defaultChecked={p === 2} className="sr-only" />{t.priorities[p]}</label>)}</div></fieldset>
        <Field label={t.assignee}>{(id) => <AssigneeSelect id={id} people={people.data ?? []} />}</Field>
        <Alert>{error}</Alert>
        <button className="btn btn-main w-full" disabled={busy}>{t.createOrder}</button>
      </form>
    </Dialog>
  );
}
function AssigneeSelect({ id, people }: { id: string; people: { id: number; name: string }[] }) {
  const me = useUser().user.id;
  return <select id={id} name="assignee" className="field" key={people.length} defaultValue={me}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
}
