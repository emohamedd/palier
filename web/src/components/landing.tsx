"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { api, useApi } from "@/lib/api";
import { LangProvider, useErr, useText } from "@/lib/lang";
import { site } from "@/lib/site";
import { canRun3D } from "@/lib/webgl";
import type { Lang, Quality, Question } from "@/lib/types";
import { AnswerView } from "./answer";
import { Bearing, Logo } from "./brand";
import type { PartId } from "./drive";
import { Icon } from "./icons";

const Drive = dynamic(() => import("./drive"), { ssr: false });
const wrap = "mx-auto w-full max-w-[84rem] px-5 sm:px-8";
const MODELS = ["CB-400", "CV-30", "BP-20"] as const;
const SAMPLES: Record<Lang, Record<string, string[]>> = {
  fr: { "CB-400": ["E42", "la bande patine", "couple des tendeurs", "mot de passe wifi"], "CV-30": ["A07", "combien de litres d'huile", "nettoyer le radiateur", "E42"], "BP-20": ["F02", "la chaîne est détendue", "charge maximale", "commander une pizza"] },
  en: { "CB-400": ["E42", "the belt slips", "lock nut torque", "wifi password"], "CV-30": ["A07", "how many litres of oil", "clean the cooler", "E42"], "BP-20": ["F02", "the chain is slack", "maximum load", "order a pizza"] },
};

function use3D() {
  const [ok, set] = useState<boolean | null>(null);
  useEffect(() => set(canRun3D()), []);
  return ok;
}

export default function Landing({ lang }: { lang: Lang }) {
  return <LangProvider value={lang}><Page lang={lang} /></LangProvider>;
}

function Page({ lang }: { lang: Lang }) {
  const s = site[lang];
  const [ask, setAsk] = useState({ text: "E42", turn: 0 });
  const demo = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const go = (text: string) => {
    setAsk((a) => ({ text, turn: a.turn + 1 }));
    demo.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };
  return (
    <>
      <a href="#demo" className="skip">{s.demoTitle}</a>
      <Hero lang={lang} onAsk={go} />
      <main>
        <Demo lang={lang} ask={ask} innerRef={demo} />
        <Story lang={lang} />
        <Notes lang={lang} />
        <Measured lang={lang} />
        <Europe lang={lang} />
        <End lang={lang} />
      </main>
    </>
  );
}

function Hero({ lang, onAsk }: { lang: Lang; onAsk: (t: string) => void }) {
  const s = site[lang];
  const [text, setText] = useState("");
  const open = useRef(1), turn = useRef(0);
  const ok = use3D();
  const still = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  // One moment on arrival: the drive unit goes together, then opens again as you scroll away.
  useEffect(() => {
    if (still) { open.current = 0; return; }
    const id = setTimeout(() => { open.current = 0; turn.current = 0.5; }, 900);
    const scroll = () => { const h = root.current?.offsetHeight ?? 1; if (scrollY > 40) open.current = Math.min(1, scrollY / (h * 0.6)); else if (performance.now() > 1500) open.current = 0; };
    addEventListener("scroll", scroll, { passive: true });
    return () => { clearTimeout(id); removeEventListener("scroll", scroll); };
  }, [still]);
  return (
    <header ref={root} className="on-green relative overflow-hidden bg-reseda text-white">
      <div className={`${wrap} flex items-center justify-between gap-4 py-5`}>
        <Logo size={36} />
        <nav className="flex items-center gap-2 sm:gap-4">
          <a href={s.other[0]} hrefLang={lang === "fr" ? "en" : "fr"} className="inline-flex min-h-11 items-center px-2 font-medium underline-offset-4 hover:underline">{s.other[1]}</a>
          <a href={`/login?lang=${lang}`} className="btn btn-white whitespace-nowrap max-sm:px-3.5">{s.open}</a>
        </nav>
      </div>
      <div className={`${wrap} grid grid-cols-[minmax(0,1fr)] items-center gap-x-6 pb-6 pt-4 lg:min-h-[min(43rem,calc(100dvh-6rem))] lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:pb-20`}>
        <div className="relative z-10 min-w-0">
          <h1 className="text-[clamp(2.3rem,6vw,5.4rem)] font-extrabold leading-[.97] tracking-[-.028em]">{s.h1.map((l) => <span key={l} className="block">{l} </span>)}</h1>
          <p className="mt-6 max-w-[34rem] text-[1.2rem] leading-relaxed">{s.lead}</p>
          <form className="mt-8 max-w-[36rem]" onSubmit={(e) => { e.preventDefault(); onAsk(text.trim() || "E42"); }}>
            <label htmlFor="hero-ask" className="font-medium">{s.tryLabel}</label>
            <div className="mt-2 flex rounded-lg border-[6px] border-[#2b322e] bg-[#b9c7a9] text-[#1d2a1b] shadow-[inset_0_3px_8px_rgba(0,0,0,.25)] focus-within:ring-4 focus-within:ring-white">
              <input id="hero-ask" value={text} onChange={(e) => setText(e.target.value)} placeholder="E42" maxLength={200} autoComplete="off" className="min-w-0 flex-1 bg-transparent px-4 py-3 font-head text-[1.7rem] font-semibold placeholder:text-[#1d2a1b]/65 focus:outline-none" />
              <button className="m-1.5 rounded-md bg-[#2b322e] px-5 font-semibold text-white hover:bg-black">{s.go}</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.samples.map((x) => <button key={x} type="button" onClick={() => onAsk(x)} className="min-h-11 rounded-md border border-white/55 px-3.5 font-medium hover:bg-white hover:text-reseda-deep">{x}</button>)}
            </div>
          </form>
        </div>
        <div className="relative -mx-5 h-[19rem] sm:h-[25rem] lg:-mr-[max(2rem,calc((100vw-84rem)/2+2rem))] lg:ml-[-5rem] lg:h-[39rem]" role="img" aria-label={s.driveAlt}>
          {ok === false ? <Image src="/img/conveyor.webp" alt="" fill className="object-contain" sizes="50vw" /> : ok ? <Drive open={open} turning={turn} fit={8} view={[4.2, 2.7, 7.6]} /> : null}
        </div>
      </div>
    </header>
  );
}

function Demo({ lang, ask, innerRef }: { lang: Lang; ask: { text: string; turn: number }; innerRef: React.RefObject<HTMLElement | null> }) {
  const s = site[lang], t = useText(), err = useErr();
  const [model, setModel] = useState<string>("CB-400");
  const [text, setText] = useState("E42");
  const [q, setQ] = useState<Question | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turn = useRef(0);
  const run = async (m: string, x: string) => {
    if (x.trim().length < 2) return;
    const n = ++turn.current;
    setBusy(true); setError(null); setText(x); setModel(m);
    try { const r = await api<Question>("/try", { model: m, text: x, lang }); if (n === turn.current) setQ(r); }
    catch (e) { if (n === turn.current) { setError(err(e)); setQ(null); } }
    finally { if (n === turn.current) setBusy(false); }
  };
  useEffect(() => { void run("CB-400", ask.text); }, [ask]); // eslint-disable-line
  const a = q?.answer;
  return (
    <section id="demo" ref={innerRef} className="scroll-mt-0 py-16 lg:py-24">
      <div className={wrap}>
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2">
          <h2 className="text-[clamp(2.1rem,4vw,3.3rem)]">{s.demoTitle}</h2>
          <p className="max-w-[36rem] self-end text-[1.1rem]">{s.demoText}</p>
        </div>
        <div className="plate mt-9 overflow-clip">
          <div className="grid grid-cols-3 border-b border-cabinet-deep" role="radiogroup" aria-label={t.onMachine}>
            {MODELS.map((m, i) => (
              <button key={m} role="radio" aria-checked={m === model} onClick={() => void run(m, SAMPLES[lang][m][0])} className={`relative flex min-h-16 flex-col items-center gap-x-3 px-2 py-2 text-center font-semibold sm:flex-row sm:px-5 sm:text-left ${i ? "border-l border-cabinet-deep" : ""} ${m === model ? "bg-reseda-pale" : "hover:bg-cabinet"}`}>
                <Image src={`/img/${["conveyor", "compressor", "wrapper"][i]}.webp`} alt="" width={72} height={54} className="rounded mix-blend-multiply" />
                <span className="text-[.95rem] leading-tight sm:text-base">{s.machines[m]}</span>
                {m === model && <motion.span layoutId="demo-tab" className="absolute inset-x-0 bottom-0 h-1 bg-reseda" />}
              </button>
            ))}
          </div>
          <form className="flex flex-wrap items-end gap-3 px-5 pt-6 sm:px-8" onSubmit={(e) => { e.preventDefault(); void run(model, text); }}>
            <div className="min-w-[14rem] flex-1">
              <label htmlFor="demo-ask" className="quiet text-[.95rem]">{t.askHint}</label>
              <input id="demo-ask" className="field mt-1" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" />
            </div>
            <button className="btn btn-main min-w-32" disabled={busy}>{busy ? <Bearing size={26} total={8} done={8} spin /> : <Icon name="search" />}{t.ask}</button>
            <div className="flex w-full flex-wrap gap-2">{SAMPLES[lang][model].map((x) => <button type="button" key={x} onClick={() => void run(model, x)} className={`min-h-11 rounded-md border px-3.5 ${x === text ? "border-reseda bg-reseda-pale font-semibold" : "border-cabinet-deep hover:border-ink"}`}>{x}</button>)}</div>
          </form>
          <div className="min-h-[30rem] px-5 pb-8 pt-7 sm:px-8 sm:pb-10" aria-live="polite" aria-busy={busy}>
            {error && <p className="border-l-[6px] border-stop bg-stop-pale px-4 py-3">{error} <button className="font-semibold underline" onClick={() => void run(model, text)}>{t.retry}</button></p>}
            {a && a.outcome !== "none" && <div className={`transition-opacity ${busy ? "opacity-40" : ""}`}><AnswerView q={q!} open /></div>}
            {a?.outcome === "none" && (
              <div className="mx-auto max-w-2xl py-10 text-center">
                <Bearing size={84} total={8} done={0} tone="#5f7150" />
                <h3 className="mt-5 text-[1.9rem]">{s.none}</h3>
                <p className="mt-3 text-[1.1rem]">{a.reason === "unknown_code" ? `${t.none.unknown_code}. ${s.known}` : s.noneText}</p>
                {a.reason === "unknown_code" && <div className="mt-4 flex flex-wrap justify-center gap-2">{a.known_codes?.map((c) => <button key={c} onClick={() => void run(model, c)} className="min-h-11 rounded-md border-2 border-reseda px-3.5 font-head text-lg font-bold hover:bg-reseda-pale">{c}</button>)}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Story({ lang }: { lang: Lang }) {
  const s = site[lang];
  const [stage, setStage] = useState(0);
  const open = useRef(0), hot = useRef(0), turning = useRef(1);
  const ok = use3D();
  const items = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.i)); }), { rootMargin: "-45% 0px -45% 0px" });
    items.current.forEach((i) => i && o.observe(i));
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    open.current = [0, 0.34, 1, 0][stage];
    hot.current = [0, 1, 0.5, 0][stage];
    turning.current = [1, 0, 0, 1.3][stage];
  }, [stage]);
  const active: PartId | null = stage === 1 || stage === 2 ? "bearing" : null;
  return (
    <section className="on-green bg-reseda-deep text-white">
      <div className={`${wrap} grid lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-10`}>
        <div className="sticky top-0 z-0 order-first h-[40dvh] bg-reseda-deep lg:order-last lg:h-dvh">
          <div className="relative h-full">
            {ok ? <Drive open={open} hot={hot} turning={turning} active={active} view={[3.4, 3.1, 8.8]} fit={9.2} /> : ok === false ? <Image src="/img/scan.webp" alt="" fill className="object-cover" sizes="60vw" /> : null}
            <AnimatePresence mode="wait">
              <motion.div key={stage} className="pointer-events-none absolute bottom-3 right-0 lg:bottom-14" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                {stage === 0 && <Image src="/img/scan.webp" alt="" width={360} height={270} className="w-28 rounded-md border-4 border-white sm:w-44 lg:w-72" />}
                {stage === 1 && <Image src="/img/panel.webp" alt="" width={360} height={270} className="w-28 rounded-md border-4 border-white sm:w-44 lg:w-72" />}
                {stage === 2 && <span className="block rounded-md bg-white px-4 py-2 font-head text-2xl font-bold text-ink lg:text-4xl">45 Nm</span>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="relative z-10 pb-[10vh] lg:pb-[20vh]">
        <h2 className="relative max-w-[17ch] bg-reseda-deep pb-6 pt-14 text-[clamp(2.1rem,4vw,3.3rem)] lg:pt-28">{s.storyTitle}</h2>
        <ol>
          {s.story.map(([h, p], i) => (
            <li key={h} data-i={i} ref={(e) => { items.current[i] = e; }} className="flex min-h-[52dvh] flex-col justify-center lg:min-h-[72dvh]">
              <div className={`bg-reseda-deep py-4 transition-opacity duration-300 ${stage === i ? "" : "lg:opacity-80"}`}>
                <Bearing size={74} total={4} done={i + 1}><span className="font-head text-xl font-bold">{i + 1}</span></Bearing>
                <h3 className="mt-5 text-[clamp(1.8rem,3vw,2.5rem)]">{h}</h3>
                <p className="mt-3 max-w-[30rem] text-[1.15rem] leading-relaxed">{p}</p>
              </div>
            </li>
          ))}
        </ol>
        </div>
      </div>
    </section>
  );
}

function Notes({ lang }: { lang: Lang }) {
  const s = site[lang];
  return (
    <section className="relative lg:grid lg:min-h-[44rem] lg:grid-cols-[1.15fr_1fr]">
      <div className="relative h-[20rem] sm:h-[26rem] lg:h-auto"><Image src="/img/notebook.webp" alt="" fill className="object-cover" sizes="(min-width:1024px) 55vw, 100vw" /></div>
      <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:px-16 lg:py-24">
        <h2 className="max-w-[14ch] text-[clamp(2.1rem,4vw,3.3rem)]">{s.notesTitle}</h2>
        <p className="mt-5 max-w-[34rem] text-[1.1rem] leading-relaxed">{s.notesText}</p>
        <blockquote className="relative z-10 mt-8 max-w-[32rem] bg-[#fffdf2] bg-[linear-gradient(#d9e2e6_1px,transparent_1px),linear-gradient(90deg,#d9e2e6_1px,transparent_1px)] bg-[size:22px_22px] px-6 py-5 text-[1.1rem] lg:-ml-28 lg:shadow-[0_10px_30px_rgba(28,36,32,.18)]">
          <p className="font-medium">{s.noteSample[0]}</p><footer className="quiet mt-3 text-[.95rem]">{s.noteSample[1]}</footer>
        </blockquote>
      </div>
    </section>
  );
}

export function Balls({ items, lang }: { items: NonNullable<Quality["result"]>["items"]; lang: Lang }) {
  const s = site[lang], t = useText();
  const [sel, setSel] = useState(() => Math.max(0, items.findIndex((i) => !i.ok)));
  const cur = items[sel];
  return (
    <div>
      <div className="flex max-w-[46rem] flex-wrap gap-1.5 sm:gap-2">
        {items.map((it, i) => (
          <button key={i} onClick={() => setSel(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setSel(i); }} aria-label={`${it.question} : ${it.ok ? s.qRight : s.qWrong}`} aria-pressed={i === sel} className="grid size-10 place-items-center">
            <span className={`block size-8 rounded-full transition-transform duration-150 ${i === sel ? "scale-[1.2] ring-2 ring-ink ring-offset-2 ring-offset-cabinet" : ""} ${it.ok ? "bg-[radial-gradient(circle_at_34%_28%,#fff_0_7%,#b9c8ab_16%,#5f7150_58%,#3c4a33)]" : "border-[3px] border-stop bg-transparent"}`} />
          </button>
        ))}
      </div>
      <div className="mt-6 min-h-24 max-w-[40rem] border-l-[6px] pl-5" style={{ borderColor: cur.ok ? "#5f7150" : "#b3171f" }} aria-live="polite">
        <p className="text-[1.35rem] font-semibold leading-snug">{cur.question}</p>
        <p className="quiet mt-1">{cur.ok ? s.qRight : s.qWrong}. {t.groups[cur.kind]}, {cur.model}.</p>
      </div>
    </div>
  );
}

function Measured({ lang }: { lang: Lang }) {
  const s = site[lang], t = useText();
  const { data } = useApi<Quality>("/quality");
  const r = data?.result;
  if (!r) return null;
  return (
    <section className="py-16 lg:py-24">
      <div className={`${wrap} grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]`}>
        <div>
          <h2 className="text-[clamp(2.1rem,4vw,3.3rem)]">{s.qTitle(r.right, r.total)}</h2>
          <p className="mt-5 max-w-[34rem] text-[1.1rem] leading-relaxed">{s.qText}</p>
          <dl className="mt-7 max-w-[30rem]">
            {Object.entries(r.groups).map(([k, [ok, n]]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-t border-cabinet-deep py-2.5"><dt>{t.groups[k]}</dt><dd className="font-head text-xl font-bold">{ok}/{n}</dd></div>
            ))}
          </dl>
        </div>
        <div className="lg:pt-3"><Balls items={r.items} lang={lang} /><p className="quiet mt-6 max-w-[40rem] text-[.98rem]">{s.qNote}</p></div>
      </div>
    </section>
  );
}

function Europe({ lang }: { lang: Lang }) {
  const s = site[lang];
  return (
    <section className="bg-plate py-16 lg:py-24">
      <div className={wrap}>
        <h2 className="text-[clamp(2.1rem,4vw,3.3rem)]">{s.euTitle}</h2>
        <p className="mt-4 max-w-[40rem] text-[1.1rem] leading-relaxed">{s.euText}</p>
        <div className="mt-10 hidden grid-cols-[.8fr_1fr_1fr] gap-x-10 pb-3 font-semibold lg:grid"><span /><span>{s.euHead[0]}</span><span>{s.euHead[1]}</span></div>
        {s.eu.map(([name, says, does, href]) => (
          <div key={name} className="grid gap-x-10 gap-y-3 border-t-2 border-reseda-pale py-7 lg:grid-cols-[.8fr_1fr_1fr]">
            <div><h3 className="text-[1.35rem]">{name}</h3><a href={href} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4">{s.source}</a></div>
            <p><span className="quiet block text-[.95rem] lg:hidden">{s.euHead[0]}</span>{says}</p>
            <p className="font-medium"><span className="quiet block text-[.95rem] font-normal lg:hidden">{s.euHead[1]}</span>{does}</p>
          </div>
        ))}
        <p className="quiet mt-2">{s.euNote}</p>
      </div>
    </section>
  );
}

function End({ lang }: { lang: Lang }) {
  const s = site[lang];
  return (
    <footer className="on-green relative bg-reseda-deep text-white">
      <div className="relative h-[17rem] sm:h-[24rem] lg:h-[32rem]"><Image src="/img/workshop.webp" alt="" fill className="object-cover object-[60%_60%]" sizes="100vw" /></div>
      <div className={`${wrap} relative -mt-28 sm:-mt-36`}>
        <div className="max-w-[38rem] bg-reseda p-7 sm:p-10">
          <h2 className="text-[clamp(2rem,3.6vw,3rem)]">{s.endTitle}</h2>
          <p className="mt-4 text-[1.1rem]">{s.endText}</p>
          <a href={`/login?lang=${lang}`} className="btn btn-white mt-6">{s.open}</a>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-9"><Logo size={30} /><p className="max-w-[44rem] text-[.95rem]">{s.foot}</p></div>
      </div>
    </footer>
  );
}
