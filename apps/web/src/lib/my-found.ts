"use client";
/**
 * F49 «Everything I found out»: readings, answers, notes, numbers dreamed, cards looked after, texts written for her, all in one list by date.
 * Signed in: her own rows (row security). A visitor: what this device keeps (lib/my-items.ts). Nothing is changed from here.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";

export const FOUND_KINDS = ["tarot", "reading", "season", "number", "transit", "note", "cardnote", "answer", "court", "day_when", "fool", "mdays", "maloud", "mthen", "dreamnum", "cycle", "cardphoto", "evening"] as const;
export type FoundKind = (typeof FOUND_KINDS)[number] | "diary" | "matrixnote" | "deep" | "report" | "chart";
export const FOUND_GROUPS = { cards: ["tarot", "reading", "season", "diary", "answer", "court", "fool", "cardphoto"], matrix: ["mdays", "maloud", "mthen", "matrixnote"], numbers: ["number", "dreamnum", "cycle", "day_when"], sky: ["transit", "evening", "chart"], texts: ["deep", "report"], notes: ["note", "cardnote"] } as const satisfies Record<string, readonly FoundKind[]>;
export type FoundGroup = keyof typeof FOUND_GROUPS;
export const groupOf = (k: FoundKind): FoundGroup => (Object.keys(FOUND_GROUPS) as FoundGroup[]).find((g) => (FOUND_GROUPS[g] as readonly string[]).includes(k)) ?? "notes";
/** `title` and `text` are her own words; `n` a number or an arcanum; `cards` what was drawn. */
export type Found = { key: string; k: FoundKind; at: string; title?: string; text?: string; n?: string; cards?: { n: number; rev?: boolean }[]; /** Detail for the address: id, card, page of a note. */ to?: string };
type Any = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "number" ? String(v) : typeof v === "string" ? v.replace(/[#*_>]+/g, " ").replace(/\s+/g, " ").trim() : ""), list = (v: unknown) => (Array.isArray(v) ? (v as Any[]).filter((c) => c && typeof c.n === "number").map((c) => ({ n: c.n as number, rev: !!c.rev })) : undefined);

/** The Fool's answers are kept as «trip.card». */
const foolCard = (ref: string) => { const n = Number(ref.split(".").pop()); return n > 0 && n < 23 ? [{ n }] : undefined; };
function fromItem(kind: string, ref: string, at: string, d: Any): Found | null {
  const b = { key: `${kind}:${ref}`, k: kind as FoundKind, at };
  switch (kind) {
    case "tarot": return { ...b, title: str(d.q) || str(d.name), text: str(d.note), cards: list(d.drawn), to: ref };
    case "reading": return { ...b, title: str(d.q), text: [str(d.note), str((d.again as Any | undefined)?.note)].filter(Boolean).join(" "), cards: list(d.cards) };
    case "season": return { ...b, text: str(d.note), cards: list(d.cards) };
    case "number": return { ...b, n: str(d.n), text: str(d.note) };
    case "transit": return str(d.note) ? { ...b, text: str(d.note) } : null;
    case "note": return { ...b, title: str(d.t), text: str(d.x), to: ref };
    case "cardnote": return { ...b, text: [d.u, d.r, d.w].map(str).filter(Boolean).join(" "), to: ref };
    case "answer": return d.set ? null : { ...b, text: str(d.t) };
    case "court": return { ...b, title: str(d.name) };
    case "day_when": return { ...b, title: str(d.name), n: str(d.date) };
    case "fool": return { ...b, text: str(d.a), cards: foolCard(ref) };
    case "mdays": return { ...b, cards: typeof d.n === "number" ? [{ n: d.n }] : undefined, text: Object.entries((d.d ?? {}) as Record<string, { t?: string }>).sort((x, y) => Number(x[0]) - Number(y[0])).map(([, v]) => str(v?.t)).filter(Boolean).join(" ") };
    case "maloud": return { ...b, title: str(d.q), text: str(d.a), cards: Number(ref) > 0 && Number(ref) < 23 ? [{ n: Number(ref) }] : undefined };
    case "mthen": return { ...b, text: str(d.a) };
    case "dreamnum": return { ...b, n: str(d.v), text: str(d.t) };
    case "cycle": return { ...b, n: ref, text: str(d.t) };
    case "cardphoto": return Number(ref) > 0 ? { ...b, text: str(d.x), cards: [{ n: Number(ref) }] } : null;
    case "evening": return str(d.x) ? { ...b, text: str(d.x), to: ref } : null;
    default: return null;
  }
}
const local = (): Found[] => FOUND_KINDS.flatMap((k) => { try { const x = JSON.parse(localStorage.getItem(`hov.items.${k}`) ?? "[]") as { ref: string; at: string; data: Any }[]; return Array.isArray(x) ? x.flatMap((r) => (typeof r?.ref === "string" && typeof r.at === "string" && r.data ? (fromItem(k, r.ref, r.at, r.data) ?? []) : [])) : []; } catch { return []; } });

async function mine(uid: string): Promise<Found[]> {
  const sb = supabaseBrowser(), any = (t: string) => sb.from(t as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>, rows = (r: { data: unknown }) => ((r.data as Any[] | null) ?? []);
  const [items, diary, notes, deep, reports, charts] = await Promise.all([
    any("member_items").select("kind, ref, data, created_at").eq("user_id", uid).in("kind", [...FOUND_KINDS]).order("created_at", { ascending: false }).limit(1000),
    any("card_diary").select("day, card, note").eq("user_id", uid).order("day", { ascending: false }).limit(1000),
    any("matrix_notes").select("id, arcanum, question, answer, updated_at").eq("user_id", uid).order("updated_at", { ascending: false }).limit(400),
    any("app_deep_readings").select("id, title, body, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(300),
    any("gen_orders").select("id, title, created_at").eq("user_id", uid).eq("status", "ready").order("created_at", { ascending: false }).limit(300),
    any("saved_charts").select("id, label, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
  ]);
  return [
    ...rows(items).flatMap((r) => fromItem(String(r.kind), String(r.ref), String(r.created_at), (r.data ?? {}) as Any) ?? []),
    ...rows(diary).filter((r) => str(r.note)).map((r): Found => ({ key: `diary:${String(r.day)}`, k: "diary", at: `${String(r.day)}T12:00:00Z`, text: str(r.note), cards: [{ n: Number(r.card) }] })),
    ...rows(notes).filter((r) => str(r.answer)).map((r): Found => ({ key: `mn:${String(r.id)}`, k: "matrixnote", at: String(r.updated_at), title: str(r.question), text: str(r.answer), cards: Number(r.arcanum) > 0 ? [{ n: Number(r.arcanum) }] : undefined })),
    ...rows(deep).map((r): Found => ({ key: `deep:${String(r.id)}`, k: "deep", at: String(r.created_at), title: str(r.title), text: str(r.body).slice(0, 4000) })),
    ...rows(reports).map((r): Found => ({ key: `rep:${String(r.id)}`, k: "report", at: String(r.created_at), title: str(r.title), to: String(r.id) })),
    ...rows(charts).map((r): Found => ({ key: `chart:${String(r.id)}`, k: "chart", at: String(r.created_at), title: str(r.label) })),
  ];
}
export function useFound() {
  const { user, loading } = useAuth(), uid = user?.id ?? null, [got, setGot] = useState<{ uid: string | null; list: Found[]; bad: boolean } | null>(null);
  const read = useCallback(async () => { const here = local(); let list = here, bad = false; if (uid) try { const m = await mine(uid), had = new Set(m.map((x) => x.key)); list = [...m, ...here.filter((x) => !had.has(x.key))]; } catch { bad = true; } setGot({ uid, list: list.sort((a, b) => (a.at < b.at ? 1 : -1)), bad }); }, [uid]);
  useEffect(() => { if (!loading) void read(); }, [loading, read]);
  return { list: got && got.uid === uid ? got.list : null, bad: !!got?.bad, signed: !!uid, again: read };
}
