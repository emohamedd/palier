"use client";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useText, useUser } from "@/lib/lang";
import type { Machine, Question } from "@/lib/types";
import { Bearing } from "./brand";
import { Icon } from "./icons";
import { useBusy } from "./ui";

/** Shaped like the machine's own panel: the display is where you type. */
export function AskPanel({ machines, fixed, initial = "", compact }: { machines?: Machine[]; fixed?: number; initial?: string; compact?: boolean }) {
  const t = useText(), { user } = useUser(), router = useRouter();
  const [machine, setMachine] = useState<number>(fixed ?? machines?.[0]?.id ?? 0);
  const [text, setText] = useState(initial);
  const [photo, setPhoto] = useState<{ url: string; code: string | null; candidates: string[] } | null>(null);
  const [reading, setReading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useBusy();
  useEffect(() => { setText(initial); }, [initial]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  const submit = () => run(async () => {
    if (text.trim().length < 2) { document.getElementById("ask")?.focus(); return; }
    const q = await api<Question>("/ask", { machine_id: machine, text, lang: user.lang });
    router.push(`/app/answers/${q.id}`);
  });
  const read = (f: File) => run(async () => {
    setReading(true); setPhoto(null);
    try {
      const b = new FormData(); b.set("file", f); b.set("machine_id", String(machine));
      const r = await api<{ code: string | null; candidates: string[] }>("/read-photo", b);
      setPhoto({ url: URL.createObjectURL(f), ...r });
      const c = r.code ?? r.candidates[0];
      if (c) setText(c);
    } finally { setReading(false); }
  });
  return (
    <form className="rounded-lg bg-reseda p-5 text-white on-green sm:p-7" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      {!compact && <h1 className="mb-5 text-[clamp(2rem,4.4vw,3.1rem)]">{t.askTitle}</h1>}
      <div className={`grid gap-4 ${fixed ? "md:grid-cols-[minmax(0,1fr)_auto]" : "md:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto] [&>div:first-child]:max-xl:md:col-span-2"}`}>
        {!fixed && machines && (
          <div><label htmlFor="ask-machine" className="mb-1.5 block font-medium">{t.onMachine}</label>
            <select id="ask-machine" value={machine} onChange={(e) => { setMachine(+e.target.value); setPhoto(null); }} className="h-[4.1rem] w-full rounded-lg border-0 bg-white px-4 font-semibold text-ink">{machines.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.model})</option>)}</select></div>
        )}
        <div className="min-w-0"><label htmlFor="ask" className="mb-1.5 block font-medium">{t.askHint}</label>
          <div className="flex min-h-[4.1rem] rounded-lg border-[6px] border-[#2b322e] bg-[#b9c7a9] text-[#1d2a1b] shadow-[inset_0_3px_8px_rgba(0,0,0,.25)] focus-within:ring-4 focus-within:ring-white">
            <input id="ask" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.askPlaceholder} maxLength={600} autoComplete="off" className="min-w-0 flex-1 bg-transparent px-3.5 font-head text-[1.45rem] font-semibold placeholder:text-[1.1rem] placeholder:font-medium placeholder:text-[#1d2a1b]/70 focus:outline-none" />
            <button type="button" onClick={() => file.current?.click()} disabled={busy} aria-label={t.photo} title={t.photo} className="grid w-14 shrink-0 place-items-center hover:bg-black/10"><Icon name="camera" size={27} /></button>
          </div>
        </div>
        <button className="btn btn-white min-h-[4.1rem] self-end justify-self-start px-7 text-[1.05rem] max-md:min-h-14 max-md:w-full" disabled={busy}>{busy ? <><Bearing size={26} total={8} done={8} spin />{reading ? t.readingPhoto : t.asking}</> : <><Icon name="search" />{t.ask}</>}</button>
      </div>
      <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-label={t.photo} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void read(f); }} />
      <AnimatePresence>{photo && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
          <div className="mt-4 flex items-center gap-4 rounded-md bg-white p-3 text-ink" role="status">
            <Image src={photo.url} alt="" width={96} height={72} unoptimized className="h-[4.5rem] w-24 rounded object-cover" />
            <p>{photo.candidates.length ? <><strong>{t.photoFound} {photo.code ?? photo.candidates.join(", ")}.</strong> {t.photoConfirm}</> : t.photoNone} <span className="quiet">{t.photoPrivacy}</span></p>
          </div>
        </motion.div>)}
      </AnimatePresence>
      {error && <p role="alert" className="mt-4 rounded-md bg-white px-4 py-3 font-medium text-stop">{error}</p>}
    </form>
  );
}
