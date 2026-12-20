"use client";
import { use, useEffect, useState } from "react";
import { Loading } from "@/components/brand";
import { State } from "@/components/ui";
import { api } from "@/lib/api";
import { LangProvider, useText } from "@/lib/lang";

/** Where the QR code on a machine leads. */
export default function Page({ params }: { params: Promise<{ token: string }> }) { const { token } = use(params); return <LangProvider value="fr"><Go token={token} /></LangProvider>; }
function Go({ token }: { token: string }) {
  const t = useText();
  const [error, setError] = useState<unknown>(null);
  useEffect(() => { api<{ id: number }>(`/scan/${encodeURIComponent(token)}`).then((m) => location.replace(`/app/machines/${m.id}`)).catch((e) => { if (e.status !== 401) setError(e); }); }, [token]);
  return <main className="p-6">{error ? <State error={error} /> : <Loading label={t.opening} />}</main>;
}
