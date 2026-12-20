"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Bearing, Logo } from "@/components/brand";
import { Alert, Field, useBusy } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { LangProvider, useText } from "@/lib/lang";
import type { Lang } from "@/lib/types";

export default function Page() { return <Suspense><Outer /></Suspense>; }
function Outer() {
  const q = useSearchParams();
  const [lang, setLang] = useState<Lang>(q.get("lang") === "en" ? "en" : "fr");
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const n = q.get("next") ?? "";
  return <LangProvider value={lang}><Login next={/^\/(app|m)(\/|$)/.test(n) ? n : "/app"} lang={lang} setLang={setLang} /></LangProvider>;
}
function Login({ next, lang, setLang }: { next: string; lang: Lang; setLang: (l: Lang) => void }) {
  const t = useText();
  const { busy, error, run } = useBusy();
  const [who, setWho] = useState<string | null>(null);
  const health = useApi<{ demo: boolean }>("/health");
  const demo = health.data?.demo;
  const go = (path: string, body: object, key: string) => run(async () => { setWho(key); await api(path, body); await api("/me/lang", { lang }); location.assign(next); await new Promise(() => {}); });
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden lg:block"><Image src="/img/scan.webp" alt="" fill priority className="object-cover" sizes="55vw" /></div>
      <div className="flex flex-col px-5 py-6 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between text-reseda-deep"><a href={lang === "fr" ? "/" : "/en"} aria-label="Palier"><Logo size={36} /></a><button className="min-h-11 px-2 font-medium text-ink hover:underline" onClick={() => setLang(lang === "fr" ? "en" : "fr")}>{lang === "fr" ? "English" : "Français"}</button></div>
        <div className="my-auto w-full max-w-md py-10">
          <h1 className="text-[clamp(2.1rem,4vw,2.9rem)]">{demo === false ? t.signIn : t.welcome}</h1>{demo !== false && <p className="mt-3">{t.demoText}</p>}
          {demo !== false && <div className="mt-7 grid gap-3">
            {([["technician", t.asTech, 4], ["manager", t.asManager, 8]] as const).map(([e, l, n]) => <button key={e} disabled={busy} onClick={() => go("/demo", { role: e }, e)} className="on-green flex min-h-20 items-center gap-4 rounded-lg bg-reseda px-5 text-left font-head text-[1.35rem] font-bold text-white transition-colors hover:bg-reseda-deep disabled:opacity-60"><Bearing size={46} total={8} done={n} spin={busy && who === e} />{l}</button>)}
          </div>}
          <div className="mt-5"><Alert>{error}</Alert></div>
          <details className="mt-6" key={String(demo)} open={demo === false}><summary className="min-h-11 py-2 font-semibold underline underline-offset-4">{t.signIn}, {t.email.toLowerCase()}</summary>
            <form className="mt-3 space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void go("/login", { email: f.get("email"), password: f.get("password") }, "form"); }}>
              <Field label={t.email}>{(id) => <input id={id} name="email" type="email" autoComplete="username" required className="field" />}</Field><Field label={t.password}>{(id) => <input id={id} name="password" type="password" autoComplete="current-password" required className="field" />}</Field>
              <button className="btn btn-main w-full" disabled={busy}>{t.signIn}</button></form></details>
        </div>
      </div>
    </main>
  );
}
