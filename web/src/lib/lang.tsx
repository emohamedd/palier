"use client";
import { createContext, useContext } from "react";
import { texts } from "./text";
import type { Lang, User } from "./types";

export const Session = createContext<{ user: User; setLang: (l: Lang) => void } | null>(null);
const Only = createContext<Lang>("fr");
export const LangProvider = Only.Provider;

export function useLang(): Lang {
  const only = useContext(Only);
  return useContext(Session)?.user.lang ?? only;
}
export function useText() { return texts[useLang()]; }
export function useUser() { const s = useContext(Session); if (!s) throw new Error("no session"); return s; }
export function useErr() { const t = useText(); return (e: unknown) => { const c = (e as { code?: string }).code ?? "unknown"; return t.errors[c] ?? t.errors.unknown; }; }
export function fmtDate(d: string, lang: Lang, time = false) {
  return new Date(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
