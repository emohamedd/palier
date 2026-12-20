"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Dialog } from "@/components/manual";
import { NoteForm } from "@/components/note-form";
import { Alert, Field, State, Title, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { fmtDate, useLang, useText, useUser } from "@/lib/lang";
import type { Machine } from "@/lib/types";

type Note = { id: number; model: string; title: string; symptom: string; fix: string; status: "pending" | "approved" | "rejected"; review_comment: string | null; created_at: string; reviewed_at: string | null; author: string | null; reviewer: string | null };
export default function Notes() {
  const t = useText();
  const { data, error, reload } = useApi<Note[]>("/notes");
  const machines = useApi<Machine[]>("/machines");
  const [add, setAdd] = useState(false), [sent, setSent] = useState(false);
  if (!data) return <State error={error} retry={reload} />;
  return (
    <>
      <Title intro={t.notesIntro} side={<button className="btn btn-main" onClick={() => { setSent(false); setAdd(true); }}><Icon name="plus" />{t.addNoteTitle}</button>}>{t.notes}</Title>
      {sent && <p role="status" className="mb-5 border-l-[6px] border-safe bg-safe-pale px-4 py-3 font-medium">{t.noteSent}</p>}
      {!data.length && <p className="plate px-6 py-8">{t.noNotes}</p>}
      <div className="columns-1 gap-5 md:columns-2">{data.map((n) => <Card key={n.id} n={n} onDone={reload} />)}</div>
      <Dialog open={add} onClose={() => setAdd(false)} title={t.addNoteTitle}><NoteForm models={[...new Set(machines.data?.map((m) => m.model) ?? [])]} onDone={() => { setAdd(false); setSent(true); void reload(); }} /></Dialog>
    </>
  );
}
function Card({ n, onDone }: { n: Note; onDone: () => Promise<void> }) {
  const t = useText(), lang = useLang(), { user } = useUser();
  const { busy, error, run } = useBusy();
  const [comment, setComment] = useState("");
  const review = (approve: boolean) => run(async () => { await api(`/notes/${n.id}/review`, { approve, comment }); await onDone(); });
  return (
    <article className={`mb-5 break-inside-avoid bg-[#fffdf2] bg-[linear-gradient(#eef2f0_1px,transparent_1px),linear-gradient(90deg,#eef2f0_1px,transparent_1px)] bg-[size:22px_22px] p-5 sm:p-6 ${n.status === "rejected" ? "opacity-65" : ""}`}>
      <p className="flex items-center justify-between gap-3"><span className="font-semibold">{n.model}</span><span className={`rounded px-2 py-0.5 text-[.92rem] font-semibold ${{ pending: "bg-warn", approved: "bg-safe text-white", rejected: "bg-cabinet-deep" }[n.status]}`}>{t.noteStatus[n.status]}</span></p>
      <h2 className="mt-2 text-[1.45rem]">{n.title}</h2><p className="quiet mt-3 text-[.95rem]">{t.symptom}</p><p>{n.symptom}</p><p className="quiet mt-3 text-[.95rem]">{t.fix}</p><p className="font-medium">{n.fix}</p>
      <p className="quiet mt-4 text-[.95rem]">{n.author}, {fmtDate(n.created_at, lang)}{n.reviewer && <>. {t.approvedBy} {n.reviewer}</>}{n.review_comment && <>. {n.review_comment}</>}</p>
      {n.status === "pending" && user.role === "manager" && <div className="mt-4 space-y-3 bg-plate p-4"><Field label={t.reviewComment}>{(id) => <input id={id} className="field" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />}</Field><Alert>{error}</Alert><div className="flex gap-3"><button className="btn btn-main" disabled={busy} onClick={() => review(true)}><Icon name="check" />{t.approve}</button><button className="btn btn-line" disabled={busy} onClick={() => review(false)}>{t.reject}</button></div></div>}
    </article>
  );
}
