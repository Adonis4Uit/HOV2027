"use client";
/** My ready phrases (idea E20): `;` and a couple of letters write a whole sentence in any field of the dashboard. Each person of the team has her own: admin_prefs.phrases and, as a copy, this device. */
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { L3p, Lang3 } from "./l3";

export type Phrase = { k: string; t: L3p };
export const PHRASES_MAX = 80;
const KEY = "hov.admin.phrases";
export const phraseKey = (v: string) => v.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 10);
export function normalizePhrases(v: unknown): Phrase[] {
  const seen = new Set<string>();
  return (Array.isArray(v) ? v : []).flatMap((x) => {
    const k = phraseKey(String(x?.k ?? "")), t: L3p = {};
    for (const l of ["pl", "en", "it"] as const) { const s = typeof x?.t?.[l] === "string" ? (x.t[l] as string).slice(0, 1500) : ""; if (s.trim()) t[l] = s; }
    if (k.length < 2 || seen.has(k) || !Object.keys(t).length) return [];
    seen.add(k); return [{ k, t }];
  }).slice(0, PHRASES_MAX);
}
export const phraseIn = (p: Phrase, l: string) => p.t[l as Lang3] || p.t.pl || p.t.it || p.t.en || "";

/** Proposed to whoever has none yet. */
export const STARTERS: Phrase[] = [
  { k: "wi", t: { pl: "Dziękuję za zaufanie i za pytanie. Patrzę na nie razem z Twoim niebem.", en: "Thank you for your trust and for your question. I am looking at it together with your sky.", it: "Grazie per la fiducia e per la domanda. La guardo insieme al tuo cielo." } },
  { k: "po", t: { pl: "Weź z tego czytania to, co Ci służy, a resztę zostaw. Decyzja zawsze należy do Ciebie.", en: "Take from this reading what serves you and leave the rest. The decision is always yours.", it: "Prendi da questa lettura quello che ti serve e lascia il resto. La decisione è sempre tua." } },
  { k: "zd", t: { pl: "W sprawach zdrowia karty nie zastępują lekarza. Jeśli coś Cię niepokoi, umów wizytę.", en: "In matters of health the cards don't replace a doctor. If something worries you, book a visit.", it: "Per la salute le carte non sostituiscono un medico. Se qualcosa ti preoccupa, prenota una visita." } },
  { k: "py", t: { pl: "Jeśli coś jest niejasne, napisz do mnie: odpowiem na tej samej stronie.", en: "If anything is unclear, write to me: I'll answer on this same page.", it: "Se qualcosa non è chiaro, scrivimi: ti rispondo in questa stessa pagina." } },
];

export function usePhrases(uid: string, first: unknown) {
  const [list, setList] = useState<Phrase[]>(() => normalizePhrases(first));
  useEffect(() => {
    if (Array.isArray(first)) return;
    try { const mine = normalizePhrases(JSON.parse(localStorage.getItem(`${KEY}.${uid}`) ?? "[]")); if (mine.length) setList(mine); } catch { /* private window */ }
  }, [first, uid]);
  // The page of the phrases and the helper that writes them keep the same list.
  useEffect(() => { const h = (e: Event) => setList(normalizePhrases((e as CustomEvent).detail)); window.addEventListener("hov:phrases-new", h); return () => window.removeEventListener("hov:phrases-new", h); }, []);
  /** False = kept only on this device. */
  const save = useCallback(async (next: Phrase[]) => {
    const v = normalizePhrases(next); setList(v); window.dispatchEvent(new CustomEvent("hov:phrases-new", { detail: v }));
    try { localStorage.setItem(`${KEY}.${uid}`, JSON.stringify(v)); } catch { /* private window */ }
    if (!uid) return false;
    const { error } = await supabaseBrowser().from("admin_prefs").upsert({ user_id: uid, phrases: v, updated_at: new Date().toISOString() });
    return !error;
  }, [uid]);
  return { list, save };
}
