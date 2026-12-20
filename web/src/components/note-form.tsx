"use client";
import { api } from "@/lib/api";
import { useText } from "@/lib/lang";
import { Alert, Field, useBusy } from "./ui";

export function NoteForm({ model, symptom, question, models, onDone }: { model?: string; symptom?: string; question?: number; models?: string[]; onDone: () => void }) {
  const t = useText();
  const { busy, error, run } = useBusy();
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); void run(async () => { await api("/notes", { model, ...f, question_id: question ?? null }); onDone(); }); }}>
      {models && <Field label={t.model}>{(id) => <select id={id} name="model" className="field">{models.map((m) => <option key={m}>{m}</option>)}</select>}</Field>}
      <Field label={t.title}>{(id) => <input id={id} name="title" className="field" required minLength={3} maxLength={160} />}</Field>
      <Field label={t.symptom}>{(id) => <textarea id={id} name="symptom" className="field" rows={3} required minLength={3} maxLength={2000} defaultValue={symptom} />}</Field>
      <Field label={t.fix}>{(id) => <textarea id={id} name="fix" className="field" rows={4} required minLength={3} maxLength={2000} />}</Field>
      <p className="quiet text-[.95rem]">{t.shareText}</p>
      <Alert>{error}</Alert>
      <button className="btn btn-main w-full" disabled={busy}>{t.save}</button>
    </form>
  );
}
