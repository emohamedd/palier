"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, use, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { ManualPage } from "@/components/manual";
import { Back, State } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useText } from "@/lib/lang";

type Doc = { id: number; title: string; model: string; lang: string; revision: string; pages: number; status: string; superseded_by: number | null; sections: { no: string | null; title: string; page: number }[] };
export default function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><Viewer id={use(params).id} /></Suspense>; }
function Viewer({ id }: { id: string }) {
  const t = useText();
  const { data: d, error, reload } = useApi<Doc>(`/documents/${id}`);
  const start = Number(useSearchParams().get("page")) || 1;
  const [page, setPage] = useState(start);
  useEffect(() => setPage(start), [start]);
  const max = d?.pages ?? 1;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,select")) return; if (e.key === "ArrowRight") setPage((p) => Math.min(max, p + 1)); if (e.key === "ArrowLeft") setPage((p) => Math.max(1, p - 1)); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [max]);
  if (!d) return <State error={error} retry={reload} />;
  const p = Math.min(Math.max(1, page), max);
  return (
    <div>
      <Back href="/app/documents">{t.manuals}</Back>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">{d.title}</h1><p className="quiet">{d.model}, {t.langs[d.lang]}, {t.rev} {d.revision}{d.superseded_by ? `. ${t.replaced}` : ""}</p></div>
        <div className="flex gap-3"><a className="btn btn-line" href={`/api/documents/${id}/file`} target="_blank" rel="noreferrer"><Icon name="print" />PDF</a><a className="btn btn-main" href={`/api/documents/${id}/file?download=true`}><Icon name="download" />{t.download}</a></div></div>
      <div className="grid items-start gap-7 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <details className="plate group lg:sticky lg:top-6" open><summary className="flex min-h-12 items-center justify-between px-4 font-semibold">{t.contents}<Icon name="down" size={18} className="group-open:rotate-180" /></summary>
          <ol className="max-h-[60dvh] overflow-auto pb-2">{d.sections.filter((s) => s.no).map((s, i) => <li key={i}><button onClick={() => setPage(s.page)} aria-current={s.page === p ? "page" : undefined} className={`flex min-h-11 w-full items-center gap-3 px-4 py-1.5 text-left leading-snug hover:bg-cabinet ${s.page === p ? "bg-reseda-pale font-medium" : ""} ${s.no!.includes(".") ? "pl-8" : "font-semibold"}`}><span className="flex-1">{s.no} {s.title}</span><span className="quiet text-[.92rem]">{s.page}</span></button></li>)}</ol></details>
        <div><div className="mb-3 flex items-center justify-center gap-4"><button className="btn btn-line !px-3" disabled={p <= 1} onClick={() => setPage(p - 1)} aria-label={t.prev}><Icon name="next" className="rotate-180" /></button><span className="min-w-32 text-center font-semibold" aria-live="polite">{t.pageOf(p, max)}</span><button className="btn btn-line !px-3" disabled={p >= max} onClick={() => setPage(p + 1)} aria-label={t.next}><Icon name="next" /></button></div>
          {d.status === "ready" && <ManualPage doc={Number(id)} page={p} marks={[]} className="mx-auto aspect-[210/297] max-w-3xl border border-cabinet-deep" />}</div>
      </div>
    </div>
  );
}
