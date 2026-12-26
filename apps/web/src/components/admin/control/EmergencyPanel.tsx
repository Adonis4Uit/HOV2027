"use client";
// Admin, Control, «Emergency switch» (F5): closes payments, the AI or new accounts in one touch, with a kind message for whoever is on the site.
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { EMERGENCY_KEYS, EMERGENCY_TEXT, type Emergency, type EmergencyKey } from "@/lib/control";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { L3Field } from "../L3Field";
import { l, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card } from "../ui";

const N: Record<EmergencyKey, { i: IconName; n: ReturnType<typeof l>; d: ReturnType<typeof l>; still: ReturnType<typeof l> }> = {
  pay: { i: "bag", n: l("Zakupy i zamówienia", "Purchases and orders", "Acquisti e ordini"), d: l("Nikt nie złoży zamówienia w sklepie, nie zamówi odczytu, raportu ani planu w aplikacji. Klientka widzi miłą wiadomość.", "Nobody can place an order in the shop, order a reading, a report or a plan of the app. The client sees a kind message.", "Nessuno può fare un ordine nel negozio, ordinare una lettura, un report o un piano dell'app. La cliente vede un messaggio gentile."), still: l("Nadal działa: przeglądanie sklepu, koszyk, konta, zespół i konta testowe.", "Still working: looking at the shop, the bag, the accounts, the team and the test accounts.", "Continua a funzionare: guardare il negozio, la borsa, gli account, il team e gli account di prova.") },
  ai: { i: "eye", n: l("Sztuczna inteligencja", "Artificial intelligence", "Intelligenza artificiale"), d: l("Pogłębione czytania, rozmowa, raporty i czytanie zdjęć znikają ze strony i z aplikacji. Opłacone raporty czekają w kolejce i ruszą same, gdy włączysz.", "Deep readings, conversation, reports and the reading of photos disappear from site and app. Reports already paid wait in the queue and start by themselves when you switch it back on.", "Letture approfondite, dialogo, report e lettura delle foto spariscono dal sito e dall'app. I report già pagati aspettano in coda e ripartono da soli quando riaccendi."), still: l("Nadal działa: wszystkie czytania pisane bez AI, a w panelu asystent i tłumaczenia.", "Still working: every reading written without AI, and in the dashboard the assistant and the translations.", "Continua a funzionare: tutte le letture scritte senza IA e, nel pannello, assistente e traduzioni.") },
  join: { i: "users", n: l("Nowe konta", "New accounts", "Nuovi account"), d: l("Nikt nie założy nowego konta: przydaje się, gdy rejestrują się automaty.", "Nobody can open a new account: useful when robots are signing up.", "Nessuno può aprire un nuovo account: utile quando si registrano dei robot."), still: l("Nadal działa: logowanie dla wszystkich, którzy już mają konto.", "Still working: sign-in for whoever already has an account.", "Continua a funzionare: l'accesso per chi ha già un account.") },
};
const T = {
  allOpen: l("Wszystko otwarte", "Everything is open", "È tutto aperto"), some: l("Zamknięte: {x}", "Closed: {x}", "Chiuso: {x}"), since: l("od {d}", "since {d}", "dal {d}"), close: l("Zamknij", "Close", "Chiudi"), open: l("Otwórz znowu", "Open again", "Riapri"), sure: l("Zamknąć teraz? Działa od razu dla wszystkich.", "Close it now? It works at once for everybody.", "Chiudo adesso? Vale subito per tutti."), yes: l("Tak, zamknij", "Yes, close", "Sì, chiudi"), no: l("Nie", "No", "No"), closed: l("zamknięte", "closed", "chiuso"),
  words: l("Co czyta klientka", "What the client reads", "Che cosa legge la cliente"), about: l("Wiadomość pokazana, gdy coś jest zamknięte na chwilę", "Message shown while something is closed for a moment", "Messaggio mostrato mentre qualcosa è chiuso per un momento"), save: l("Zapisz słowa", "Save the words", "Salva le parole"), back: l("Wróć do gotowych słów", "Back to the ready words", "Torna alle parole pronte"), saved: l("Zapisano", "Saved", "Salvato"), err: l("Nie zapisało się. Spróbuj jeszcze raz.", "It was not saved. Try again.", "Non si è salvato. Riprova."),
};
export function EmergencyPanel({ initial }: { initial: Emergency }) {
  const L = useL(), toast = useToast(), [e, setE] = useState(initial), [ask, setAsk] = useState<EmergencyKey | null>(null), [busy, setBusy] = useState(false), shut = EMERGENCY_KEYS.filter((k) => e[k]);
  const put = async (v: Emergency) => { setBusy(true); const r = await setSetting("emergency", v); setBusy(false); if (!r.ok) return toast(T.err[L], "error"); setE(v); toast(T.saved[L], "ok"); };
  const flip = (k: EmergencyKey, on: boolean) => { setAsk(null); const v = { ...e, [k]: on }; void put({ ...v, at: v.pay || v.ai || v.join ? (shut.length ? e.at : new Date().toISOString()) : undefined }); };
  return (
    <div className="space-y-5">
      <Card className={cn(shut.length > 0 && "!border-red-600/50 !bg-red-600/8")}><p role="status" className="font-display text-3xl leading-tight">{shut.length ? T.some[L].replace("{x}", shut.map((k) => N[k].n[L]).join(", ")) : T.allOpen[L]}</p>{shut.length > 0 && e.at && <p className={cn(soft, "mt-1")}>{T.since[L].replace("{d}", new Date(e.at).toLocaleString(L, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}</p>}</Card>
      <div className="grid items-stretch gap-5 lg:grid-cols-3">{EMERGENCY_KEYS.map((k) => (
        <Card key={k} className={cn("flex flex-col", e[k] && "!border-red-600/50")}>
          <div className="flex items-center gap-3"><Icon name={N[k].i} className="h-6 w-6 shrink-0 text-[#B08D57]" /><h2 className="font-display text-2xl leading-tight">{N[k].n[L]}</h2></div>
          <p className="mt-3 text-[15px] leading-relaxed">{N[k].d[L]}</p><p className={cn(soft, "mt-2 flex-1")}>{N[k].still[L]}</p>
          <div className="mt-5">{ask === k ? <><p className="mb-3 text-[15px]">{T.sure[L]}</p><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => flip(k, true)} className="hov-bt rounded-md bg-red-700 text-white hover:bg-red-800">{T.yes[L]}</button><button type="button" onClick={() => setAsk(null)} className={btnGhost}>{T.no[L]}</button></div></> : <button type="button" disabled={busy} onClick={() => (e[k] ? flip(k, false) : setAsk(k))} className={cn(e[k] ? btnPrimary : btnGhost, "!h-12 w-full")}>{e[k] ? T.open[L] : T.close[L]}</button>}</div>
        </Card>
      ))}</div>
      <Card>
        <h2 className="font-display text-2xl">{T.words[L]}</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">{(["pay", "join"] as const).map((k) => { const own = e.words[k], v = { ...EMERGENCY_TEXT[k], ...own }; return <L3Field key={k} label={N[k].n[L]} about={T.about.en} rows={4} max={400} value={v} onChange={(x) => setE({ ...e, words: { ...e.words, [k]: x } })} />; })}</div>
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => { const w = { ...e.words }; for (const k of ["pay", "join"] as const) if (JSON.stringify({ ...EMERGENCY_TEXT[k], ...w[k] }) === JSON.stringify(EMERGENCY_TEXT[k])) delete w[k]; void put({ ...e, words: w }); }} className={btnPrimary}>{T.save[L]}</button><button type="button" disabled={busy} onClick={() => void put({ ...e, words: {} })} className={btnGhost}>{T.back[L]}</button></div>
      </Card>
    </div>
  );
}
