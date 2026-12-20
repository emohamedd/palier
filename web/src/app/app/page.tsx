"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AskPanel } from "@/components/ask";
import { Icon } from "@/components/icons";
import { Dialog } from "@/components/manual";
import { Alert, Field, Lamp, State, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useText, useUser } from "@/lib/lang";
import type { Machine } from "@/lib/types";

export default function Home() {
  const t = useText(), { user } = useUser();
  const { data, error, reload } = useApi<Machine[]>("/machines");
  const recent = useApi<{ id: number; text: string; outcome: string; machine: string }[]>("/questions");
  const [add, setAdd] = useState(false);
  if (!data) return <State error={error} retry={reload} />;
  return (
    <div className="space-y-12">
      {data.length > 0 && <AskPanel machines={data} />}
      <section aria-labelledby="machines">
        <div className="mb-4 flex items-center justify-between gap-4"><h2 id="machines" className="text-[1.9rem]">{t.machines}</h2>{user.role === "manager" && <button className="btn btn-line" onClick={() => setAdd(true)}><Icon name="plus" />{t.addMachine}</button>}</div>
        <ul className="plate divide-y divide-cabinet-deep">
          {data.map((m) => (
            <li key={m.id}>
              <Link href={`/app/machines/${m.id}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-3 py-3 first:rounded-t-lg hover:bg-reseda-pale/45 sm:grid-cols-[8rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-5">
                {m.image ? <Image src={m.image} alt="" width={160} height={120} className="rounded mix-blend-multiply" /> : <span className="grid aspect-[4/3] place-items-center rounded bg-cabinet text-reseda"><Icon name="machine" size={34} /></span>}
                <span className="min-w-0 leading-snug"><span className="block font-head text-[1.3rem] font-bold">{m.name}</span><span className="quiet">{m.model}, {m.location}</span><span className="mt-1 block sm:hidden"><Lamp status={m.status} /></span></span>
                <span className="hidden sm:block"><Lamp status={m.status} /></span>
                <span className={`hidden sm:block ${m.open_orders ? "font-medium" : "quiet"}`}>{m.open_orders ? t.openOrders(m.open_orders) : t.noOpen}</span>
                <Icon name="next" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {!!recent.data?.length && (
        <section aria-labelledby="recent"><h2 id="recent" className="mb-3 text-[1.45rem]">{t.recent}</h2>
          <ul className="flex flex-wrap gap-2">{recent.data.map((q) => <li key={q.id}><Link href={`/app/answers/${q.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-cabinet-deep bg-plate px-3.5 hover:border-ink"><span className="font-semibold">{q.text}</span><span className="quiet">{q.machine}</span></Link></li>)}</ul>
        </section>
      )}
      <AddMachine open={add} onClose={() => setAdd(false)} onDone={() => { setAdd(false); void reload(); }} />
    </div>
  );
}

function AddMachine({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const t = useText();
  const { busy, error, run } = useBusy();
  return (
    <Dialog open={open} onClose={onClose} title={t.addMachine}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); void run(async () => { await api("/machines", { ...f, criticality: 2 }); onDone(); }); }}>
        {([["name", t.name, 2, 80], ["model", t.model, 1, 60], ["serial", t.serial, 1, 60], ["location", t.location, 1, 80]] as const).map(([k, l, min, max]) => <Field key={k} label={l}>{(id) => <input id={id} name={k} required minLength={min} maxLength={max} className="field" />}</Field>)}
        <Alert>{error}</Alert>
        <button className="btn btn-main w-full" disabled={busy}>{t.addMachine}</button>
      </form>
    </Dialog>
  );
}
