"use client";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useText } from "@/lib/lang";
import type { Cite, Question } from "@/lib/types";
import { Icon, Sign } from "./icons";
import { ManualPane, type Mark } from "./manual";

const BAR = { danger: "border-stop bg-stop-pale", warning: "border-warn bg-warn-pale", notice: "border-must bg-must-pale" } as const;

export function Warning({ c, onShow, active }: { c: Cite; onShow?: () => void; active?: boolean }) {
  const k = c.kind as keyof typeof BAR;
  const inner = <><Sign kind={k} /><span className="flex-1 font-medium">{c.text}</span></>;
  const cls = `flex w-full items-start gap-3.5 border-l-[6px] px-4 py-3 text-left ${BAR[k]} ${active ? "ring-2 ring-ink" : ""}`;
  return onShow ? <button type="button" onClick={onShow} className={cls}>{inner}</button> : <div className={cls}>{inner}</div>;
}

/** Steps on the left, the manufacturer's page on the right, always showing the sentence being read. */
export function AnswerView({ q, open = false, actions, after }: { q: Question; open?: boolean; actions?: React.ReactNode; after?: React.ReactNode }) {
  const t = useText();
  const a = q.answer;
  const p = a.procedure;
  const cites = useMemo(() => [...(a.fault ? [a.fault] : []), ...(p ? [...p.warnings, ...p.steps, ...(p.lockout?.steps ?? []), ...p.intro] : []), ...a.passages], [a, p]);
  const first = p?.steps[0] ?? a.passages[0] ?? a.fault;
  const [active, setActive] = useState<number | null>(a.fault?.id ?? first?.id ?? null);
  const [lock, setLock] = useState(false);
  const touched = useRef(false);

  // The fault row is shown first, then the view moves on to the first step.
  useEffect(() => {
    touched.current = false;
    setActive(a.fault?.id ?? first?.id ?? null);
    if (!a.fault || !p?.steps[0]) return;
    const id = setTimeout(() => { if (!touched.current) setActive(p.steps[0].id); }, 2600);
    return () => clearTimeout(id);
  }, [q]); // eslint-disable-line

  const show = (id: number) => { touched.current = true; setActive(id); };
  const cur = cites.find((c) => c.id === active) ?? first;
  const doc = a.documents.find((d) => d.id === cur?.document_id) ?? a.documents[0];
  const marks: Mark[] = cites.filter((c) => c.document_id === doc?.id).map((c) => ({ id: c.id, page: c.page, bbox: c.bbox, tone: c.kind === "danger" ? "danger" : "read" }));
  if (a.outcome === "none" || !cur || !doc) return null;

  const stepButton = (s: Cite, i: number) => {
    const on = s.id === active;
    return (
      <li key={s.id}>
        <button type="button" onClick={() => show(s.id)} aria-pressed={on} className={`group flex w-full gap-4 rounded-md px-3 py-3 text-left transition-colors ${on ? "bg-warn-pale" : "hover:bg-cabinet"}`}>
          <span className={`mt-px grid size-8 shrink-0 place-items-center rounded-full border-2 font-head font-bold leading-none ${on ? "border-ink bg-ink text-white" : "border-reseda text-reseda-deep"}`}>{i + 1}</span>
          <span className="flex-1 pt-0.5">{s.text}</span>
          <span className={`quiet shrink-0 pt-1 text-[.88rem] ${on ? "!text-ink" : ""}`}>{t.page} {s.page}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,.92fr)] lg:gap-10">
      <div className="min-w-0 space-y-6">
        {a.uncertain && (
          <div className="flex items-start gap-3 rounded-md border-2 border-dashed border-[#a77e00] bg-warn-pale px-4 py-3"><Sign kind="warning" size={30} /><p><strong>{t.uncertain}.</strong> {t.uncertainText}</p></div>
        )}
        {a.fault && a.fault.data && (
          <section aria-label={a.fault.code ?? undefined}>
            <button type="button" onClick={() => show(a.fault!.id)} className="block w-full text-left">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="rounded-md border-[5px] border-[#2b322e] bg-[#b9c7a9] px-4 pb-1 pt-1.5 font-head text-[2.2rem] font-semibold leading-none text-[#1d2a1b] shadow-[inset_0_2px_5px_rgba(0,0,0,.25)]">{a.fault.code}</motion.span>
                <h2 className="min-w-[10ch] flex-1 text-[1.7rem]">{a.fault.data.meaning}</h2>
              </div>
              <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {a.fault.data.cause && <div><dt className="quiet text-[.92rem]">{t.cause}</dt><dd className="font-medium">{a.fault.data.cause}</dd></div>}
                {a.fault.data.action && <div><dt className="quiet text-[.92rem]">{t.action}</dt><dd className="font-medium">{a.fault.data.action}</dd></div>}
              </dl>
            </button>
            {a.guessed && <p className="quiet mt-3 text-[.95rem]">{t.guessed}</p>}
          </section>
        )}
        {actions}
        {p && (
          <>
            {(p.warnings.length > 0 || p.lockout) && (
              <section aria-labelledby="before" className="space-y-2.5">
                <h3 id="before" className="text-[1.15rem]">{t.before}</h3>
                {p.warnings.map((w) => <Warning key={w.id} c={w} onShow={() => show(w.id)} active={active === w.id} />)}
                {p.lockout && (
                  <div className="overflow-hidden rounded-md border-2 border-must">
                    <button type="button" onClick={() => { setLock(!lock); if (!lock) show(p.lockout!.steps[0].id); }} aria-expanded={lock} className="flex w-full items-center gap-3.5 bg-must-pale px-4 py-3 text-left">
                      <Sign kind="must" /><span className="flex-1 font-semibold">{p.lockout.no} {p.lockout.title}</span>
                      <Icon name="down" className={`transition-transform ${lock ? "rotate-180" : ""}`} />
                    </button>
                    <motion.div initial={false} animate={{ height: lock ? "auto" : 0 }} className="overflow-hidden" transition={{ duration: 0.28 }} inert={!lock}>
                      <ol className="p-2">{p.lockout.steps.map(stepButton)}</ol>
                    </motion.div>
                  </div>
                )}
              </section>
            )}
            {p.steps.length > 0 && (
              <section aria-labelledby="steps">
                <h3 id="steps" className="text-[1.5rem]">{p.title}</h3>
                {p.intro.map((i) => <p key={i.id} className="quiet mt-1">{i.text}</p>)}
                <ol className="-mx-3 mt-3 space-y-0.5">{p.steps.map(stepButton)}</ol>
              </section>
            )}
          </>
        )}
        {a.passages.map((c, i) => (
          <button key={c.id} type="button" onClick={() => show(c.id)} aria-pressed={c.id === active} className={`block w-full rounded-md border-l-[6px] px-5 py-4 text-left ${c.id === active ? "border-warn bg-warn-pale" : "border-cabinet-deep hover:bg-cabinet"}`}>
            <span className="quiet text-[.92rem]">{c.section}, {t.page} {c.page}</span>
            {c.data?.cells && c.data.cells.length > 1
              ? <span className="mt-1 block">{c.data.cells.map(([h, v], k) => <span key={k} className={k === 0 ? "block font-medium" : `block font-head font-bold ${i === 0 ? "text-[1.7rem] leading-tight" : "text-[1.15rem]"}`}>{v}<span className="sr-only"> ({h})</span></span>)}</span>
              : <span className={`mt-1 block ${i === 0 ? "text-[1.15rem] font-medium" : ""}`}>{c.text}</span>}
          </button>
        ))}
        <p className="quiet text-[.95rem]">{t.exact} {t.answeredIn(q.ms)}.</p>
        {after}
      </div>
      <div className="sticky top-0 z-20 order-first -mx-2 bg-plate pb-2 lg:top-6 lg:order-none lg:mx-0 lg:pb-0">
        <ManualPane doc={doc.id} title={doc.title} revision={doc.revision} pages={doc.pages} page={cur.page} marks={marks} active={active} open={open} href={open ? undefined : `/app/documents/${doc.id}?page=${cur.page}`} />
      </div>
    </div>
  );
}
