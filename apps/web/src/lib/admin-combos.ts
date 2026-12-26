"use client";
/** My shortcuts (F10): several actions one after the other under one button. Kept in admin_prefs.combos and, as a copy, on this device. */
import { useCallback, useEffect, useState } from "react";
import { FEATURE_DEFS } from "./features";
import type { L3p } from "./l3";
import { supabaseBrowser } from "./supabase/client";

export type ComboStep = { k: "open"; h: string; n: string } | { k: "restore" } | { k: "refresh" } | { k: "on" | "off"; key: string };
export type Combo = { id: string; n: string; s: ComboStep[] };
export const COMBOS_MAX = 8, STEPS_MAX = 8;
const KEY = "hov.admin.combos";
export function normalizeCombos(v: unknown): Combo[] {
  const seen = new Set<string>();
  return (Array.isArray(v) ? v : []).flatMap((x): Combo[] => {
    const id = String(x?.id ?? "").slice(0, 24), n = String(x?.n ?? "").trim().slice(0, 40);
    const s = (Array.isArray(x?.s) ? x.s : []).flatMap((y: Record<string, unknown>): ComboStep[] => {
      if (y?.k === "open") { const h = String(y.h ?? ""); return /^\/(admin|aistudio|desk)([/?#][\w\-/?=&.%#]*)?$/.test(h) && h.length <= 160 ? [{ k: "open", h, n: String(y.n ?? "").trim().slice(0, 60) }] : []; }
      if (y?.k === "restore" || y?.k === "refresh") return [{ k: y.k }];
      if (y?.k === "on" || y?.k === "off") return FEATURE_DEFS.some((d) => d.key === y.key) ? [{ k: y.k, key: String(y.key) }] : [];
      return [];
    }).slice(0, STEPS_MAX);
    return /^[a-z0-9-]{2,24}$/.test(id) && n && !seen.has(id) && seen.add(id) ? [{ id, n, s }] : [];
  }).slice(0, COMBOS_MAX);
}
const n3 = (pl: string, en: string, it: string): Required<L3p> => ({ pl, en, it });
/** Ready ones, to add with a tap and change. */
export const READY_COMBOS: { id: string; n: Required<L3p>; what: Required<L3p>; s: ComboStep[] }[] = [
  { id: "open-day", n: n3("Zacznij dzień", "Open the day", "Apri la giornata"), what: n3("Do zrobienia, wiadomości, zamówienia.", "What to do, messages, orders.", "Da fare, messaggi, ordini."), s: [{ k: "open", h: "/admin/today?tab=todo", n: "" }, { k: "open", h: "/admin/inbox", n: "" }, { k: "open", h: "/admin/orders", n: "" }] },
  { id: "close-day", n: n3("Zamknij dzień", "Close the day", "Chiudi la giornata"), what: n3("Zamówienia, odczyty, zmiany z dziś, kopia.", "Orders, readings, today's changes, a copy.", "Ordini, letture, modifiche di oggi, una copia."), s: [{ k: "open", h: "/admin/orders", n: "" }, { k: "open", h: "/admin/readings", n: "" }, { k: "open", h: "/admin/today?tab=log", n: "" }, { k: "restore" }] },
  { id: "big-change", n: n3("Przed dużą zmianą", "Before a big change", "Prima di una modifica grande"), what: n3("Kopia, szkic, a potem odświeżenie strony.", "A copy, the draft, then the site made fresh.", "Una copia, la bozza, poi il sito aggiornato."), s: [{ k: "restore" }, { k: "open", h: "/admin/drafts", n: "" }, { k: "refresh" }] },
  { id: "new-piece", n: n3("Nowa rzecz w sklepie", "A new piece in the shop", "Un capo nuovo in negozio"), what: n3("Dodaj rzecz, sprawdź zdjęcia, napisz post.", "Add the piece, check the photos, write the post.", "Aggiungi il capo, controlla le foto, scrivi il post."), s: [{ k: "open", h: "/admin/products/new", n: "" }, { k: "open", h: "/admin/products/photos", n: "" }, { k: "open", h: "/admin/social", n: "" }] },
];
export const runCombo = (c: Combo) => window.dispatchEvent(new CustomEvent("hov:combo", { detail: c }));
export function useCombos(uid: string, first: unknown) {
  const [list, setList] = useState<Combo[]>(() => normalizeCombos(first));
  useEffect(() => { if (Array.isArray(first)) return; try { const mine = normalizeCombos(JSON.parse(localStorage.getItem(`${KEY}.${uid}`) ?? "[]")); if (mine.length) setList(mine); } catch { /* private window */ } }, [first, uid]);
  // The page that edits them and the menu keep the same list.
  useEffect(() => { const h = (e: Event) => setList(normalizeCombos((e as CustomEvent).detail)); window.addEventListener("hov:combos-new", h); return () => window.removeEventListener("hov:combos-new", h); }, []);
  /** False = kept only on this device. */
  const save = useCallback(async (next: Combo[]) => {
    const v = normalizeCombos(next); setList(v); window.dispatchEvent(new CustomEvent("hov:combos-new", { detail: v }));
    try { localStorage.setItem(`${KEY}.${uid}`, JSON.stringify(v)); } catch { /* private window */ }
    if (!uid) return false;
    const { error } = await supabaseBrowser().from("admin_prefs").upsert({ user_id: uid, combos: v, updated_at: new Date().toISOString() });
    return !error;
  }, [uid]);
  return { list, save };
}
