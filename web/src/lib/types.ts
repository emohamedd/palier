export type Lang = "fr" | "en";
export type User = { id: number; email: string; name: string; role: "technician" | "manager"; lang: Lang };
export type Cite = {
  id: number; kind: "paragraph" | "step" | "danger" | "warning" | "notice" | "fault" | "row"; text: string; page: number; bbox: number[]; document_id: number;
  code: string | null; data: { meaning?: string; cause?: string; action?: string; cells?: [string, string][] } | null; section?: string;
};
export type SectionRef = { no: string | null; title: string; page: number; document_id: number };
export type Procedure = SectionRef & { intro: Cite[]; warnings: Cite[]; steps: Cite[]; rows: Cite[]; lockout: { no: string; title: string; page: number; steps: Cite[] } | null };
export type Doc = { id: number; title: string; lang: string; revision: string; pages: number };
export type Answer = {
  outcome: "fault" | "procedure" | "info" | "none"; score: number; documents: Doc[]; fault: Cite | null; procedure: Procedure | null; passages: Cite[];
  notes: { id: number; title: string; symptom: string; fix: string; author: string | null; reviewer: string | null; reviewed_at: string | null }[];
  reason: "no_document" | "unknown_code" | "not_covered" | null; closest: SectionRef[]; uncertain?: boolean; guessed?: boolean; code?: string; known_codes?: string[];
  machine: { id: number; name: string; model: string; location: string; image: string | null };
};
export type Question = { id: number | null; text: string; lang: Lang; ms: number; feedback: number | null; escalated: boolean; answer: Answer; work_order_id?: number | null };
export type Machine = { id: number; name: string; model: string; serial: string; location: string; status: "running" | "watch" | "stopped"; criticality: number; image: string | null; open_orders: number; last_repair: string | null };
export type Quality = { result: { total: number; right: number; groups: Record<string, [number, number]>; median_ms: number; wrong: { model: string; question: string; expected: string; got: string }[]; items: { model: string; question: string; kind: string; ok: boolean }[] } | null; created_at: string | null };
