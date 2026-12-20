/**
 * How a model is paid, as a small coloured tag shown next to every service / model name:
 * free (green), trial (teal), sub = included in an active subscription (violet), subpaid = subscription + some paid models
 * (indigo), freepaid = free + paid models (amber), paid (red), off = service switched off in «Active services» (grey).
 * The page tells this module which services are off and which subscriptions are active (setBill), so every tag
 * on the page follows the dashboard switches without passing props around.
 */
import { useSyncExternalStore } from "react";
import { AI_PROVIDERS, modelSource } from "./ai-settings";

export type Bill = "free" | "trial" | "sub" | "subpaid" | "freepaid" | "paid" | "off";
type Ctx = { off: string[]; subs: { p: string; on: boolean; mode?: "sub" | "credit" | "free" }[] };

let CTX: Ctx = { off: [], subs: [{ p: "nano", on: true }, { p: "arliai", on: true }] };
const subs = new Set<() => void>();
export function setBill(c: Partial<Ctx>) {
  const next = { off: c.off ?? CTX.off, subs: c.subs ?? CTX.subs };
  if (JSON.stringify(next) === JSON.stringify(CTX)) return;
  CTX = next;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useBill = () => useSyncExternalStore(subscribe, () => CTX, () => CTX);

const subOn = (c: Ctx, p: string) => c.subs.some((s) => s.p === p && s.on && (s.mode ?? "sub") === "sub");
const modeOn = (c: Ctx, p: string, m: "credit" | "free") => c.subs.some((s) => s.p === p && s.on && s.mode === m);

/** Tag of a whole service (provider key). */
export function provBill(p: string, c: Ctx = CTX): Bill {
  if (c.off.includes(p)) return "off";
  if (p === "openrouter") return "freepaid";
  if (p === "nano") return subOn(c, p) ? "subpaid" : "paid";
  if (p === "arliai") return subOn(c, p) ? "sub" : "paid";
  const k = AI_PROVIDERS.find((x) => x.k === p)?.kind ?? "free";
  if (subOn(c, p)) return "sub";
  if (modeOn(c, p, "credit")) return "paid";
  if (modeOn(c, p, "free")) return "free";
  return k === "paid" ? "paid" : k === "trial" ? "trial" : k === "sub" ? "paid" : "free";
}

/** Tag of one model. `price` = USD per image (image catalogue), when known; `image` = it is an image model. */
export function modelBill(id: string, o: { price?: number | null; image?: boolean; unprefixed?: string } = {}, c: Ctx = CTX): Bill {
  const s = modelSource(id, o.unprefixed ?? "nano");
  const p = s.k;
  if (c.off.includes(p)) return "off";
  if (p === "openrouter") return /:free$/.test(s.model) ? "free" : "paid";
  if (p === "nano") {
    if (o.image || o.price != null) return o.price === 0 ? (subOn(c, p) ? "sub" : "free") : "paid";
    return subOn(c, p) ? "subpaid" : "paid";
  }
  return provBill(p, c);
}

export const BILL_TEXT: Record<string, Record<Bill, string>> = {
  en: { free: "Free", trial: "Trial", sub: "Subscription", subpaid: "Sub + paid", freepaid: "Free + paid", paid: "Paid", off: "Off" },
  it: { free: "Gratis", trial: "Prova", sub: "Abbonamento", subpaid: "Abbon. + pag.", freepaid: "Gratis + pag.", paid: "A pagamento", off: "Spento" },
  pl: { free: "Darmowy", trial: "Próbny", sub: "Abonament", subpaid: "Abon. + płatne", freepaid: "Darm. + płatne", paid: "Płatny", off: "Wyłączony" },
};
export const BILL_HELP: Record<string, Record<Bill, string>> = {
  en: { free: "Free service: costs nothing", trial: "Free trial credits", sub: "Included in an active subscription", subpaid: "Some models included in the subscription, others paid per use", freepaid: "Some models free, others paid per use", paid: "Paid per use (or the subscription is not active)", off: "Switched off in Active services: not used" },
  it: { free: "Servizio gratuito: non costa nulla", trial: "Crediti di prova gratuiti", sub: "Incluso in un abbonamento attivo", subpaid: "Alcuni modelli inclusi nell'abbonamento, altri a pagamento a consumo", freepaid: "Alcuni modelli gratis, altri a pagamento a consumo", paid: "A pagamento a consumo (o abbonamento non attivo)", off: "Spento in Servizi attivi: non viene usato" },
  pl: { free: "Darmowa usługa: nic nie kosztuje", trial: "Darmowe kredyty próbne", sub: "W ramach aktywnego abonamentu", subpaid: "Część modeli w abonamencie, reszta płatna za użycie", freepaid: "Część modeli darmowa, reszta płatna za użycie", paid: "Płatne za użycie (lub abonament nieaktywny)", off: "Wyłączone w Aktywnych usługach: nieużywane" },
};
/** Short mark for plain-text places (options of a <select>). */
export const BILL_DOT: Record<Bill, string> = { free: "🟢", trial: "🔵", sub: "🟣", subpaid: "🟣", freepaid: "🟡", paid: "🔴", off: "⚫" };
export const BILL_CLS: Record<Bill, string> = {
  free: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  trial: "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200",
  sub: "bg-violet-100 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200",
  subpaid: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200",
  freepaid: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  paid: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  off: "bg-black/10 text-black/60 line-through dark:bg-white/10 dark:text-white/50",
};

/** Model ids grouped by service, for <optgroup> lists: [[provider key, service name + tag, [[id, label]]]]. */
export function groupModels(ids: string[], lang = "en", o: { image?: boolean; unprefixed?: string } = {}): [string, string, [string, string][]][] {
  const L = lang === "it" || lang === "pl" ? lang : "en";
  const g = new Map<string, [string, string][]>();
  for (const id of ids) {
    const s = modelSource(id, o.unprefixed ?? "nano");
    const b = modelBill(id, o);
    if (!g.has(s.k)) g.set(s.k, []);
    g.get(s.k)!.push([id, `${BILL_DOT[b]} ${s.model} · ${BILL_TEXT[L]![b]}`]);
  }
  return [...g.entries()].map(([k, list]) => [k, `${AI_PROVIDERS.find((p) => p.k === k)?.name ?? k} · ${BILL_TEXT[L]![provBill(k)]}`, list]);
}
