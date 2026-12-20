/* Drawn for Palier on a 24 grid, 1.8 stroke, square ends like stamped plate marks. */
const paths = {
  machine: <><path d="M3 18h18M5 18v-3M19 18v-3" /><rect x="3" y="9" width="18" height="6" rx="3" /><path d="M7 12h.01M12 12h.01M17 12h.01M8 9V5h6v4" /></>,
  wrench: <path d="M14.5 6.5a4.5 4.5 0 0 1 5.9-1.2l-3 3 .5 2.2 2.2.5 1.3-1.3a4.6 4.6 0 0 1-6.4 4.3L8.5 20.5a2 2 0 0 1-3-3l6.6-6.5a4.6 4.6 0 0 1 2.4-4.5Z" />,
  book: <><path d="M4 5.5C6.5 4 9.5 4 12 5.5v14C9.500 18 6.500 18 4 19.500Z" /><path d="M20 5.500C17.500 4 14.500 4 12 5.500v14c2.500-1.500 5.500-1.500 8 0Z" /></>,
  note: <><path d="M5 3.500h10l4 4v13H5Z" /><path d="M15 3.500v4h4M8.500 12h7M8.500 16h4.500" /></>,
  gauge: <><path d="M4 18a9 9 0 1 1 16 0" /><path d="m12 14 4-5M12 14h.01" /></>,
  search: <><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5 5" /></>,
  camera: <><path d="M3 8h4l1.500-3h7L17 8h4v11H3Z" /><circle cx="12" cy="13" r="3.600" /></>,
  lock: <><rect x="5" y="10.500" width="14" height="10" rx="1.500" /><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500" /></>,
  unlock: <><rect x="5" y="10.500" width="14" height="10" rx="1.500" /><path d="M8 10.500V7.500a4 4 0 0 1 7.700-1.500" /></>,
  check: <path d="m4.500 12.500 5 5 10-11" />,
  close: <path d="m5.500 5.500 13 13M18.500 5.500l-13 13" />,
  back: <path d="M20 12H4.500M11 5.500 4.500 12l6.500 6.500" />,
  next: <path d="m9 5 7 7-7 7" />,
  down: <path d="m5 9 7 7 7-7" />,
  print: <><path d="M7 8V3.500h10V8M7 17H3.500V8h17v9H17" /><path d="M7 14h10v6.500H7Z" /></>,
  download: <path d="M12 4v11M7 10.500l5 5 5-5M4.500 20h15" />,
  plus: <path d="M12 5v14M5 12h14" />,
  out: <path d="M14 4H5v16h9M10 12h10.500M16.500 8l4 4-4 4" />,
  up: <path d="M7 11v9H4v-9ZM7 11l4-7.500c1.700 0 2.500 1 2.300 2.600L12.800 10H19c1.200 0 2 1 1.700 2.200l-1.500 6.300a2 2 0 0 1-2 1.500H7" />,
  qr: <><path d="M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4Z" /><path d="M14 14h2.500v2.500M20 14v2.500M14 20h2.500M20 20h.01" /></>,
  zoom: <><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5 5M10.500 8v5M8 10.500h5" /></>,
  clock: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" /></>,
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 22, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">{paths[name]}</svg>;
}

/** Safety signs, used only with their ISO 3864 meaning. */
export function Sign({ kind, size = 36 }: { kind: "danger" | "warning" | "notice" | "must"; size?: number }) {
  if (kind === "must") return <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#1b5583" /><g fill="none" stroke="#fff" strokeWidth="2.600"><rect x="11.500" y="18" width="17" height="12" rx="1.500" /><path d="M14.500 18v-4a5.500 5.500 0 0 1 11 0v4M20 22.500v3.500" /></g></svg>;
  if (kind === "notice") return <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#1b5583" /><path d="M20 10v13M20 27.500v3" stroke="#fff" strokeWidth="3.600" /></svg>;
  const red = kind === "danger";
  return <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0" aria-hidden="true"><path d="M20 3.500 38 35H2Z" fill={red ? "#b3171f" : "#f2b705"} stroke={red ? "#b3171f" : "#1c2420"} strokeWidth="2.500" strokeLinejoin="round" /><path d="M20 14v11M20 28.500v3" stroke={red ? "#fff" : "#1c2420"} strokeWidth="3.400" /></svg>;
}
