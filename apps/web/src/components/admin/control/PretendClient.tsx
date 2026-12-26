"use client";
// Admin, Control, «The pretend client» (F2): a test account walks the whole road by itself (sign-up, bag, order, payment, reading) and says where it stopped.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { l, soft, useL } from "../studio/kit";
import { btnGhost, btnPrimary, Card } from "../ui";

const STEPS = ["pages", "make", "enter", "sky", "bag", "order", "pay", "reading", "readpay", "account", "clean"] as const;
type Step = (typeof STEPS)[number];
type St = { s: "wait" | "run" | "ok" | "bad" | "skip"; note?: string; ms?: number };
const N: Record<Step, ReturnType<typeof l>> = {
  pages: l("Strony, które otwiera klientka", "The pages a client opens", "Le pagine che apre una cliente"), make: l("Rejestracja nowego konta (testowego)", "Sign-up of a new (test) account", "Registrazione di un nuovo account (di prova)"), enter: l("Logowanie e-mailem i hasłem", "Sign-in with e-mail and password", "Accesso con email e password"),
  sky: l("Jej profil jest na swoim miejscu", "Her profile is in its place", "Il suo profilo è al suo posto"), bag: l("Rzecz odłożona do koszyka", "A piece put in the bag", "Un capo messo nella borsa"), order: l("Zamówienie złożone", "Order placed", "Ordine inviato"), pay: l("Zapłacone pieniędzmi na niby", "Paid with play money", "Pagato con soldi finti"),
  reading: l("Odczyt osobisty zamówiony", "Personal reading ordered", "Lettura personale ordinata"), readpay: l("Odczyt opłacony", "Reading paid", "Lettura pagata"), account: l("Zamówienie i odczyt widać na jej koncie", "Order and reading appear in her account", "Ordine e lettura compaiono nel suo account"), clean: l("Sprzątanie: rzecz wraca do sklepu, konto znika", "Cleaning: the piece goes back to the shop, the account goes away", "Pulizia: il capo torna in negozio, l'account sparisce"),
};
const T = {
  lead: l("Przycisk zakłada konto testowe i przechodzi całą drogę prawdziwej klientki, bez pieniędzy i bez e-maili na zewnątrz. Gdzie się zatrzyma, tam jest coś do poprawienia. Trwa około pół minuty.", "The button makes a test account and walks the whole road of a real client, without money and without e-mails going out. Where it stops, there is something to put right. It takes about half a minute.", "Il pulsante crea un account di prova e fa tutta la strada di una cliente vera, senza soldi e senza email verso l'esterno. Dove si ferma, c'è qualcosa da sistemare. Dura circa mezzo minuto."),
  go: l("Wyślij klientkę na niby", "Send the pretend client", "Fai partire la cliente finta"), again: l("Jeszcze raz", "Once more", "Ancora una volta"), busy: l("Idzie…", "Walking…", "Sta camminando…"), good: l("Przeszła całą drogę.", "She went the whole way.", "Ha fatto tutta la strada."), stop: l("Zatrzymała się tutaj: {x}", "She stopped here: {x}", "Si è fermata qui: {x}"), sec: l("s", "s", "s"),
  test: l("Tryb testowy strony jest wyłączony: bez niego nie zapłaci pieniędzmi na niby.", "The test mode of the site is off: without it she cannot pay with play money.", "La modalità di prova del sito è spenta: senza, non può pagare con soldi finti."), open: l("Włącz tryb testowy", "Switch the test mode on", "Accendi la modalità di prova"),
  none: l("W sklepie nie ma żadnej dostępnej rzeczy.", "There is no piece available in the shop.", "In negozio non c'è nessun capo disponibile."), notest: l("Zamówienie nie zostało oznaczone jako próba: nie płacę.", "The order was not marked as a trial: I do not pay.", "L'ordine non è stato segnato come prova: non pago."), empty: l("Nic nie widać na koncie.", "Nothing appears in the account.", "Nell'account non compare niente."),
  mail: l("E-maile sprawdzisz w Admin, E-maile: klientka na niby ma wymyślony adres i nic do niej nie wychodzi.", "Look at the e-mails in Admin, E-mails: the pretend client has an invented address and nothing is sent to it.", "Le email si controllano in Admin, Email: la cliente finta ha un indirizzo inventato e non le arriva niente."),
};
export function PretendClient({ testOn, done }: { testOn: boolean; done: Record<string, string> }) {
  const L = useL(), [st, setSt] = useState<Record<Step, St>>(() => Object.fromEntries(STEPS.map((s) => [s, { s: "wait" }])) as Record<Step, St>), [busy, setBusy] = useState(false), [end, setEnd] = useState<Step | "ok" | "">(""), live = useRef(false);
  const run = async () => {
    if (live.current) return; live.current = true; setBusy(true); setEnd("");
    setSt(Object.fromEntries(STEPS.map((s) => [s, { s: "wait" }])) as Record<Step, St>);
    const me = supabaseBrowser(), c: { sb?: SupabaseClient; id?: string; email?: string; pass?: string; piece?: string; order?: string; reading?: string } = {};
    const admin = async (body: Record<string, unknown>) => { const { data, error } = await me.functions.invoke("hov-admin", { body }); if (error) { let m = error.message; try { m = (await (error as { context?: Response }).context?.json())?.error ?? m; } catch { /* plain */ } throw new Error(m); } return data as Record<string, string>; };
    const ask = <X,>(r: { data: X; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
    const payIt = async (kind: "order" | "reading", id: string) => { const r = ask(await c.sb!.rpc("test_pay", { p_kind: kind, p_id: id, p_method: "card", p_outcome: "success" })) as { ok?: boolean; outcome?: string } | null; if (!r?.ok) throw new Error(r?.outcome ?? "?"); return ""; };
    const isTest = async (tbl: "orders" | "readings", id: string) => { for (let i = 0; i < 4; i++) { const r = await c.sb!.from(tbl).select("is_test, number").eq("id", id).maybeSingle(); if (r.data?.is_test) return r.data.number as number; await new Promise((ok) => setTimeout(ok, 500)); } throw new Error(T.notest[L]); };
    const DO: Record<Step, () => Promise<string>> = {
      pages: async () => { const bad: string[] = []; for (const p of ["", "/shop", "/readings", "/register", "/login", "/tarot", "/matrix", "/terms"]) { const r = await fetch(`/${L}${p}`, { cache: "no-store" }).catch(() => null); if (!r?.ok) bad.push(`${p || "/"} ${r?.status ?? "?"}`); } if (bad.length) throw new Error(bad.join(", ")); return "8"; },
      make: async () => { const r = await admin({ action: "create", name: "Cliente Finta", emailMode: "fake", locale: L, pln: 9000, eur: 2500, site: true, app: false, simulate: true, label: "walk" }); c.id = r.id; c.email = r.email; c.pass = r.password; return r.email ?? ""; },
      enter: async () => { c.sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `hov.walk.${Date.now()}` } }) as SupabaseClient; const { error } = await c.sb.auth.signInWithPassword({ email: c.email!, password: c.pass! }); if (error) throw new Error(error.message); return ""; },
      sky: async () => { const d = ask(await c.sb!.from("profiles").select("full_name, role").eq("id", c.id!).maybeSingle()) as { full_name: string } | null; if (!d) throw new Error("profile"); return d.full_name ?? ""; },
      bag: async () => { const d = ask(await c.sb!.from("products").select("id, title").eq("status", "available").order("price").limit(1)) as { id: string; title: string }[]; if (!d[0]) throw new Error(T.none[L]); c.piece = d[0].id; ask(await c.sb!.rpc("cart_hold", { p_product: d[0].id, p_viewer: crypto.randomUUID() })); return d[0].title; },
      order: async () => { const d = ask(await c.sb!.rpc("place_order", { p_product_ids: [c.piece!], p_address: { name: "Cliente Finta", phone: "000 000 000", line1: "Test 1", line2: "", city: "Warszawa", postcode: "00-001", country: "Polska" }, p_shipping_method: "pickup", p_notes: "", p_currency: "PLN", p_code: null })) as { order_id: string; order_number: number }[]; c.order = d[0]!.order_id; return `#${d[0]!.order_number}`; },
      pay: async () => { await isTest("orders", c.order!); return payIt("order", c.order!); },
      reading: async () => { const d = ask(await c.sb!.rpc("order_reading_v2", { p_kind: "tarot", p_subject: { name: "Cliente Finta", date: "", lang: L, locale: L, for: "me" }, p_currency: "PLN", p_email: null, p_note: "Test" })) as { reading_id: string; reading_number: number }[]; c.reading = d[0]!.reading_id; return `#${d[0]!.reading_number}`; },
      readpay: async () => { await isTest("readings", c.reading!); return payIt("reading", c.reading!); },
      account: async () => { const [a, b] = await Promise.all([c.sb!.from("orders").select("status").eq("id", c.order!).maybeSingle(), c.sb!.from("readings").select("status").eq("id", c.reading!).maybeSingle()]); if (a.data?.status !== "paid" || b.data?.status !== "paid") throw new Error(`${T.empty[L]} ${a.data?.status ?? "?"} / ${b.data?.status ?? "?"}`); return ""; },
      clean: async () => { if (c.order) ask(await me.rpc("set_order_status", { p_order: c.order, p_status: "cancelled", p_tracking: null } as never)); if (c.id) await admin({ action: "delete", user: c.id }); return ""; },
    };
    let bad: Step | "" = "";
    for (const s of STEPS) {
      if (bad && s !== "clean") { setSt((o) => ({ ...o, [s]: { s: "skip" } })); continue; }
      const t0 = performance.now(); setSt((o) => ({ ...o, [s]: { s: "run" } }));
      try { const note = await DO[s](); setSt((o) => ({ ...o, [s]: { s: "ok", note, ms: performance.now() - t0 } })); } catch (e) { bad ||= s; setSt((o) => ({ ...o, [s]: { s: "bad", note: e instanceof Error ? e.message : String(e), ms: performance.now() - t0 } })); }
    }
    setEnd(bad || "ok"); setBusy(false); live.current = false;
    if (!bad) void setSetting("launch", { done: { ...done, walk: new Date().toISOString().slice(0, 10) } });
  };
  return (
    <div className="space-y-5">
      <Card>
        <p className={cn(soft, "max-w-3xl")}>{T.lead[L]}</p>
        {!testOn && <div className="mt-4 rounded-lg bg-amber-500/12 p-4 text-[15px] leading-relaxed"><p>{T.test[L]}</p><Link href="/admin/labtest" className={cn(btnGhost, "mt-3")}>{T.open[L]}</Link></div>}
        <div className="mt-5 flex flex-wrap items-center gap-4"><button type="button" disabled={busy || !testOn} onClick={() => void run()} className={cn(btnPrimary, "!h-12 !px-6")}>{busy ? T.busy[L] : end ? T.again[L] : T.go[L]}</button>{end && <p role="status" className={cn("text-[16px]", end === "ok" ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>{end === "ok" ? T.good[L] : T.stop[L].replace("{x}", N[end][L])}</p>}</div>
      </Card>
      <Card>
        <ol className="space-y-1">{STEPS.map((s, i) => { const x = st[s]; return (
          <li key={s} className={cn("flex min-h-14 items-start gap-4 rounded-lg px-2 py-3 transition-colors", x.s === "run" && "bg-[#B08D57]/10", x.s === "skip" && "opacity-45")}>
            <span aria-hidden className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm tabular-nums", x.s === "ok" ? "border-transparent bg-emerald-600/15 text-emerald-700 dark:text-emerald-300" : x.s === "bad" ? "border-transparent bg-red-600/15 text-red-700 dark:text-red-300" : x.s === "run" ? "border-[#B08D57] motion-safe:animate-pulse" : "border-black/15 dark:border-white/20")}>{x.s === "ok" ? <Icon name="check" className="h-4 w-4" /> : x.s === "bad" ? <Icon name="close" className="h-4 w-4" /> : i + 1}</span>
            <span className="min-w-0 flex-1 pt-1"><span className="block text-[16px] leading-snug">{N[s][L]}</span>{x.note && <span className={cn("mt-0.5 block text-sm break-words", x.s === "bad" ? "text-red-700 dark:text-red-300" : "text-black/55 dark:text-white/55")}>{x.note}</span>}</span>
            {!!x.ms && <span className="shrink-0 pt-1.5 text-sm text-black/50 tabular-nums dark:text-white/50">{(x.ms / 1000).toFixed(1)} {T.sec[L]}</span>}
          </li>
        ); })}</ol>
        <p className={cn(soft, "mt-4 border-t border-black/[0.06] pt-4 dark:border-white/10")}>{T.mail[L]}</p>
      </Card>
    </div>
  );
}
