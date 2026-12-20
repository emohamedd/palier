"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useText } from "@/lib/lang";
import { Bearing } from "./brand";
import { Icon } from "./icons";

const A4: [number, number] = [595.28, 841.89];
const sizes = new Map<number, Promise<[number, number][]>>();
const sizesOf = (id: number) => {
  if (!sizes.has(id)) sizes.set(id, api<{ pages: [number, number][] }>(`/documents/${id}/size`).then((r) => r.pages).catch(() => { sizes.delete(id); return []; }));
  return sizes.get(id)!;
};
export type Mark = { id: number; page: number; bbox: number[]; tone?: "read" | "danger" | "warning" };
const tones = { read: "#f2b705", danger: "#b3171f", warning: "#f2b705" };
export const pageUrl = (doc: number, page: number, open: boolean) => `/api${open ? "/try" : ""}/documents/${doc}/pages/${page}.webp`;

/** One page of the manual. The view travels to the passage being read and marks it. */
export function ManualPage({ doc, page, marks, active, open = false, travel = true, className = "" }: {
  doc: number; page: number; marks: Mark[]; active?: number | null; open?: boolean; travel?: boolean; className?: string;
}) {
  const t = useText();
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<[number, number]>([0, 0]);
  const [size, setSize] = useState<[number, number]>(A4);
  const [ready, setReady] = useState<string | null>(null);
  const src = pageUrl(doc, page, open);
  useEffect(() => { if (!open) void sizesOf(doc).then((s) => s[page - 1] && setSize(s[page - 1])); }, [doc, page, open]);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setView([e.contentRect.width, e.contentRect.height]));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const here = marks.filter((m) => m.page === page);
  const focus = here.find((m) => m.id === active) ?? null;
  const [w, h] = view;
  const full = w * (size[1] / size[0]);
  let z = 1, x = 0, y = 0;
  if (focus && travel && w) {
    const [x0, y0, x1, y1] = focus.bbox.map((v) => (v / size[0]) * w);
    // Keep the whole text column in view, so no sentence is ever cut.
    const left = Math.min(...here.map((m) => m.bbox[0])) / size[0] * w, right = Math.max(x1, ...here.map((m) => m.bbox[2] / size[0] * w));
    z = Math.min(1.6, Math.max(1, (w * 0.95) / (right - Math.min(left, x0))));
    x = Math.min(0, Math.max(w - w * z, w / 2 - ((Math.min(left, x0) + right) / 2) * z));
    y = Math.min(0, Math.max(h - full * z, h * 0.45 - ((y0 + y1) / 2) * z));
  }
  return (
    <div ref={box} className={`relative overflow-hidden bg-white ${className}`}>
      <motion.div className="absolute left-0 top-0 w-full origin-top-left" initial={false} animate={{ x, y, scale: z }} transition={still ? { duration: 0 } : { type: "spring", stiffness: 95, damping: 20 }} style={{ height: full || undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={src} src={src} alt={`${t.page} ${page}`} width={1240} height={Math.round(1240 * size[1] / size[0])} className="block h-full w-full select-none" draggable={false} onLoad={() => setReady(src)} />
        {ready === src && here.map((m) => {
          const on = m.id === active, c = tones[m.tone ?? "read"];
          const pad = 3;
          return (
            <motion.span key={`${src}-${m.id}`} aria-hidden="true" className="absolute origin-left mix-blend-multiply" initial={still ? false : { scaleX: 0 }} animate={{ scaleX: 1, opacity: on ? 1 : 0.28 }} transition={{ duration: on ? 0.55 : 0.25, ease: [0.3, 0.7, 0.2, 1] }}
              style={{ left: `${((m.bbox[0] - pad) / size[0]) * 100}%`, top: `${((m.bbox[1] - pad) / size[1]) * 100}%`, width: `${((m.bbox[2] - m.bbox[0] + pad * 2) / size[0]) * 100}%`, height: `${((m.bbox[3] - m.bbox[1] + pad * 2) / size[1]) * 100}%`, background: m.tone === "danger" ? "rgba(179,23,31,.22)" : on ? "#ffe27a" : "#fff0b8", borderLeft: on ? `3px solid ${c}` : undefined }} />
          );
        })}
      </motion.div>
      {ready !== src && <div className="absolute inset-0 grid place-items-center bg-white text-reseda"><Bearing size={44} total={8} done={8} spin /></div>}
    </div>
  );
}

export function ManualPane({ doc, title, revision, pages, page, marks, active, open, href, className = "", viewClass = "aspect-[16/10] lg:aspect-[5/6] lg:max-h-[calc(100dvh-9rem)]" }: {
  doc: number; title: string; revision: string; pages: number; page: number; marks: Mark[]; active?: number | null; open?: boolean; href?: string; className?: string; viewClass?: string;
}) {
  const t = useText();
  const [big, setBig] = useState(false);
  return (
    <figure className={`overflow-hidden rounded-lg border border-cabinet-deep bg-plate ${className}`}>
      <figcaption className="flex items-center gap-3 border-b border-cabinet-deep px-4 py-1 lg:py-2.5">
        <Icon name="book" className="text-reseda" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-semibold">{title}</span>
          <span className="quiet text-[.88rem]">{t.pageOf(page, pages)}, {t.rev} {revision}</span>
        </span>
        <button type="button" onClick={() => setBig(true)} aria-label={t.zoomPage} title={t.zoomPage} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-cabinet"><Icon name="zoom" /></button>
      </figcaption>
      <ManualPage doc={doc} page={page} marks={marks} active={active} open={open} className={viewClass} />
      {href && <a href={href} className="hidden min-h-12 items-center justify-between border-t border-cabinet-deep px-4 font-semibold hover:bg-cabinet lg:flex">{t.openManual}<Icon name="next" size={18} /></a>}
      <Dialog open={big} onClose={() => setBig(false)} title={`${title}, ${t.page} ${page}`} wide>
        <div className="mx-auto max-w-3xl"><ManualPage doc={doc} page={page} marks={marks} active={active} open={open} travel={false} className="aspect-[210/297]" /></div>
      </Dialog>
    </figure>
  );
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const t = useText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.dialog ref={ref} key="d" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.2 }}
          className={`m-auto max-h-[92dvh] w-[min(94vw,${wide ? "60rem" : "34rem"})] overflow-auto rounded-lg bg-plate p-0 text-ink backdrop:bg-ink/55`} style={{ width: `min(94vw, ${wide ? "60rem" : "34rem"})` }}>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-cabinet-deep bg-plate px-5 py-3">
            <h2 className="text-xl">{title}</h2>
            <button type="button" onClick={onClose} aria-label={t.close} className="-mr-2 grid size-11 place-items-center rounded-md hover:bg-cabinet"><Icon name="close" /></button>
          </div>
          <div className="p-5">{children}</div>
        </motion.dialog>
      )}
    </AnimatePresence>
  );
}
