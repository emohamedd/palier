"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Bearing, Loading, Logo } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import { State } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { LangProvider, Session } from "@/lib/lang";
import { texts } from "@/lib/text";
import type { Lang, User } from "@/lib/types";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { data: user, error, reload, setData } = useApi<User>("/me");
  const path = usePathname();
  useEffect(() => { if (user) document.documentElement.lang = user.lang; }, [user]);
  const session = useMemo(() => user && { user, setLang: (lang: Lang) => { setData({ ...user, lang }); void api("/me/lang", { lang }); } }, [user, setData]);
  if (!user || !session) return <LangProvider value="fr">{error && error.status !== 401 ? <div className="p-6"><State error={error} retry={reload} /></div> : <Loading label={texts.fr.loading} />}</LangProvider>;
  const t = texts[user.lang];
  const items: [string, IconName, string][] = [["/app", "machine", t.workshop], ["/app/work", "wrench", t.orders], ["/app/documents", "book", t.manuals], ["/app/notes", "note", t.notes]];
  if (user.role === "manager") items.push(["/app/insights", "gauge", t.followup]);
  const on = (h: string) => (h === "/app" ? path === "/app" || path.startsWith("/app/machines") || path.startsWith("/app/answers") : path.startsWith(h));
  const out = async () => { await api("/logout", {}).catch(() => {}); location.assign("/login"); };
  return (
    <Session value={session}>
      <a href="#main" className="skip">{t.skip}</a>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <header className="no-print on-green flex items-center justify-between bg-reseda-deep px-5 py-2.5 text-white lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:px-4 lg:py-7">
          <Link href="/app" className="inline-flex min-h-11 items-center lg:px-3"><Logo size={30} /></Link>
          <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/20 bg-reseda-deep pb-[env(safe-area-inset-bottom)] lg:static lg:mt-9 lg:flex-col lg:gap-1 lg:border-0 lg:pb-0">
            {items.map(([href, icon, label]) => (
              <Link key={href} href={href} aria-current={on(href) ? "page" : undefined} className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-[.8rem] font-medium leading-tight lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3.5 lg:rounded-md lg:px-3 lg:text-base ${on(href) ? "" : "hover:bg-white/10"}`}>
                {on(href) && <motion.span layoutId="nav" className="absolute inset-0 bg-reseda lg:rounded-md" transition={{ type: "spring", stiffness: 480, damping: 38 }} />}
                <Icon name={icon} className="relative" /><span className="relative text-center">{icon === "note" ? <><span className="lg:hidden">Notes</span><span className="hidden lg:inline">{label}</span></> : label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-3">
            <div className="hidden items-center gap-3 px-3 lg:flex"><Bearing size={34} total={8} done={user.role === "manager" ? 8 : 4} /><span className="leading-tight"><span className="block font-semibold">{user.name}</span><span className="text-[.9rem] opacity-85">{t.roles[user.role]}</span></span></div>
            <div className="flex items-center gap-1 lg:px-1">
              <button onClick={() => session.setLang(user.lang === "fr" ? "en" : "fr")} className="min-h-11 rounded-md px-2.5 font-medium hover:bg-white/10" lang={user.lang === "fr" ? "en" : "fr"}>{user.lang === "fr" ? "English" : "Français"}</button>
              <button onClick={out} aria-label={t.signOut} title={t.signOut} className="grid size-11 place-items-center rounded-md hover:bg-white/10"><Icon name="out" /></button>
            </div>
          </div>
        </header>
        <main id="main" className="min-w-0 px-5 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-16 lg:pt-10"><div className="mx-auto max-w-[78rem]">{children}</div></main>
      </div>
    </Session>
  );
}
