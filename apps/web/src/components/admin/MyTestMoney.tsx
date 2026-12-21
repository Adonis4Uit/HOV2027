"use client";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type State = { super: boolean; pln: number; eur: number; points: number; unlimited: boolean; tester: boolean; simulate: boolean; mode: boolean };
const T = {
  pl: { lead: "Pieniądze i Venus Point na niby, tylko do testów: płacisz nimi w sklepie krok po kroku jak naprawdę, nic nie jest pobierane. Każdy administrator ustawia swoje.", pln: "Złote (PLN)", eur: "Euro (EUR)", points: "Venus Point", unl: "Venus Point bez limitu", tester: "Moje zakupy są testowe (płacę pieniędzmi na niby)", save: "Zapisz", saved: "Zapisano", def: "Kwoty startowe", wait: "To zadziała po zatwierdzeniu aktualizacji bazy w Supabase.", mode: "Tryb testowy strony jest wyłączony (Ustawienia › Tryb testowy): bez niego zakupy nie są testowe.", err: "Nie udało się zapisać" },
  en: { lead: "Play money and Venus Points, for tests only: you pay with them in the shop step by step as for real, nothing is ever charged. Every administrator sets their own.", pln: "Zloty (PLN)", eur: "Euro (EUR)", points: "Venus Points", unl: "Unlimited Venus Points", tester: "My purchases are tests (I pay with play money)", save: "Save", saved: "Saved", def: "Starting amounts", wait: "This will work after the database update is accepted in Supabase.", mode: "The site's test mode is off (Settings › Test mode): without it purchases are not tests.", err: "Could not save" },
  it: { lead: "Soldi e Venus Point finti, solo per le prove: ci paghi nel negozio passo per passo come per davvero, non viene addebitato nulla. Ogni amministratore imposta i suoi.", pln: "Zloty (PLN)", eur: "Euro (EUR)", points: "Venus Point", unl: "Venus Point infiniti", tester: "I miei acquisti sono di prova (pago con soldi finti)", save: "Salva", saved: "Salvato", def: "Importi iniziali", wait: "Funzionerà dopo aver accettato l'aggiornamento del database in Supabase.", mode: "La modalità di prova del sito è spenta (Impostazioni › Modalità test): senza, gli acquisti non sono di prova.", err: "Non salvato" },
} as const;

/** An administrator's own play money and Venus Points (Admin › Lab Test and Account › Settings). Nothing here is real money. */
export function MyTestMoney({ lang }: { lang: string }) {
  const t = T[lang as keyof typeof T] ?? T.en;
  const [s, setS] = useState<State | null>(null);
  const [f, setF] = useState({ pln: "", eur: "", points: "", unlimited: false, tester: true });
  const [missing, setMissing] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const take = (d: State) => { setS(d); setF({ pln: String(Number(d.pln)), eur: String(Number(d.eur)), points: String(d.points), unlimited: d.unlimited, tester: d.tester }); };
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().rpc("my_test_money");
    if (error || !data) return setMissing(true);
    take(data as State);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const n = (v: string) => Math.max(0, Math.min(10_000_000, Number(v.replace(/\s/g, "").replace(",", ".")) || 0));
  const save = async () => {
    setBusy(true); setMsg("");
    const { data, error } = await supabaseBrowser().rpc("set_my_test_money", { p_pln: n(f.pln), p_eur: n(f.eur), p_points: Math.round(n(f.points)), p_unlimited: f.unlimited, p_tester: f.tester });
    setBusy(false);
    if (error || !data) return setMsg(`${t.err}${error ? `: ${error.message}` : ""}`);
    take(data as State); setMsg(t.saved);
  };
  const field = "h-11 w-full rounded-md border border-current/15 bg-transparent px-3 font-mono text-sm outline-none focus:border-[#B08D57]";
  if (missing) return <p className="text-sm opacity-60">{t.wait}</p>;
  if (!s) return <div className="h-24 animate-pulse rounded-md bg-current/5" />;
  return (
    <div>
      <p className="text-sm leading-relaxed opacity-65">{t.lead}</p>
      {!s.mode && <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">{t.mode}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {([["pln", t.pln], ["eur", t.eur], ["points", t.points]] as const).map(([k, label]) => (
          <label key={k} className="block"><span className="mb-1.5 block text-[11px] tracking-[0.08em] uppercase opacity-60">{label}</span>
            <input inputMode="decimal" className={cn(field, k === "points" && f.unlimited && "opacity-40")} value={k === "points" && f.unlimited ? "∞" : f[k]} disabled={k === "points" && f.unlimited} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
      </div>
      <div className="mt-4 space-y-2 text-sm">
        <label className="flex items-start gap-2.5"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#B08D57]" checked={f.unlimited} onChange={(e) => setF({ ...f, unlimited: e.target.checked })} />{t.unl}</label>
        <label className="flex items-start gap-2.5"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#B08D57]" checked={f.tester} onChange={(e) => setF({ ...f, tester: e.target.checked })} />{t.tester}</label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => void save()} className="inline-flex h-11 items-center rounded-md bg-[#17151A] px-5 text-sm font-medium text-white disabled:opacity-50 dark:bg-[#C6A15B] dark:text-[#111014]">{busy ? "…" : t.save}</button>
        <button type="button" onClick={() => setF({ ...f, pln: s.super ? "1000000" : "800000", eur: s.super ? "100000" : "10000", unlimited: s.super || f.unlimited, tester: true })} className="inline-flex h-11 items-center rounded-md border border-current/15 px-4 text-sm">{t.def}</button>
        <span role="status" className="text-sm opacity-70">{msg}</span>
      </div>
    </div>
  );
}
