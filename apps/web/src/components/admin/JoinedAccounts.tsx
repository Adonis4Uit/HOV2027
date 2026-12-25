"use client";
/** Admin › Users › Joined accounts (N51): who joined what, taking two accounts apart again, days before the closed one is removed. */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { ACCOUNT_JOIN, type AccountJoinCfg, normalizeAccountJoin } from "@/lib/perks";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Row = { id: string; keep_id: string; keep_email: string | null; old_id: string | null; old_email: string; status: "done" | "undone"; counts: Record<string, number>; points: number; done_at: string; undone_at: string | null; removed_at: string | null; ends: string };
const W = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  title: W("Połączone konta", "Joined accounts", "Account uniti"),
  lead: W("Klientka łączy dwa swoje konta w Konto › Ustawienia, kodem wysłanym na adres drugiego konta. Tutaj widać, co się przeniosło, i można to cofnąć, dopóki zamknięte konto nie zostanie usunięte.", "A client joins her two accounts in Account › Settings, with a code sent to the address of the other one. Here you see what moved, and you can undo it until the closed account is removed.", "Una cliente unisce i suoi due account in Account › Impostazioni, con un codice mandato all'indirizzo dell'altro. Qui vedi che cosa si è spostato e puoi tornare indietro finché l'account chiuso non viene eliminato."),
  sw: W("Wyłącznik", "Switch", "Interruttore"), none: W("Nikt jeszcze nie połączył kont.", "Nobody has joined accounts yet.", "Nessuno ha ancora unito due account."), err: W("Nie udało się wczytać listy.", "The list could not be loaded.", "Non sono riuscito a caricare l'elenco."),
  into: W("jest teraz w", "is now in", "ora è in"), ends: W("Usunięcie zamkniętego konta", "Closed account removed on", "L'account chiuso si elimina il"), gone: W("Zamknięte konto usunięte", "Closed account removed", "Account chiuso eliminato"), undone: W("Cofnięte", "Undone", "Annullato"),
  undo: W("Rozdziel konta", "Take them apart", "Separa di nuovo"), sure: W("Na pewno? Rozdziel", "Sure? Take apart", "Confermi? Separa"), ok: W("Konta znów są osobne", "The accounts are separate again", "Gli account sono di nuovo separati"),
  days: W("Dni do usunięcia zamkniętego konta (od 1 do 365)", "Days before the closed account is removed (1 to 365)", "Giorni prima di eliminare l'account chiuso (da 1 a 365)"), save: W("Zapisz", "Save", "Salva"), saved: W("Zapisano", "Saved", "Salvato"), reset: W("Domyślnie", "Default", "Predefinito"),
  t: { orders: W("Zamówienia", "Orders", "Ordini"), reports: W("Raporty", "Reports", "Report"), readings: W("Odczyty", "Readings", "Letture"), saved: W("Zapisane", "Saved", "Salvati"), wishes: W("Ulubione", "Wishlist", "Preferiti"), closet: W("Szafa", "Wardrobe", "Armadio"), diary: W("Dziennik", "Diary", "Diario"), salon: W("Salon", "Salon", "Salone"), messages: W("Wiadomości", "Messages", "Messaggi"), requests: W("Prośby", "Requests", "Richieste"), codes: W("Kody", "Codes", "Codici"), points: W("Venus Points", "Venus Points", "Venus Points"), premium: W("Dni Premium", "Premium days", "Giorni Premium") } as Record<string, ReturnType<typeof W>>,
};

export function JoinedAccounts({ cfg }: { cfg: AccountJoinCfg }) {
  const loc = useLocale(), l = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en", toast = useToast(), [pending, start] = useTransition();
  const [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false), [sure, setSure] = useState(""), [days, setDays] = useState(cfg.days);
  const load = useCallback(async () => { const { data, error } = (await supabaseBrowser().rpc("account_join_list" as never)) as unknown as { data: Row[] | null; error: unknown }; setBad(!!error); setRows(data ?? []); }, []);
  useEffect(() => { void load(); }, [load]);
  const day = (x: string) => new Date(x).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
  const undo = (id: string) => start(async () => { const { data, error } = (await supabaseBrowser().rpc("account_join_undo" as never, { p_id: id } as never)) as unknown as { data: { ok?: boolean; error?: string } | null; error: { message: string } | null }; setSure(""); if (error || data?.error) toast(error?.message ?? data?.error ?? "error", "error"); else toast(T.ok[l]); void load(); });
  const save = (d: number) => start(async () => { const v = normalizeAccountJoin({ days: d }), r = await setSetting("account_join", v); setDays(v.days); r.ok ? toast(T.saved[l]) : toast(r.error, "error"); });
  return (
    <div id="joined" className="scroll-mt-28"><Card title={T.title[l]} className="mb-6">
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{T.lead[l]} <Link href="/admin/options#t-account" className="border-b border-current">{T.sw[l]}</Link></p>
      {bad ? <p role="alert" className="text-sm">{T.err[l]}</p> : !rows ? <div className="h-12 animate-pulse rounded-md bg-black/5 dark:bg-white/5" aria-hidden /> : !rows.length ? <p className="text-sm">{T.none[l]}</p> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-4 rounded-xl border border-black/10 p-4 md:flex-row md:items-center dark:border-white/10">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-relaxed break-words"><b className="font-medium [overflow-wrap:anywhere]">{r.old_email}</b> {T.into[l]} <Link href={`/admin/users/${r.keep_id}`} className="[overflow-wrap:anywhere] underline">{r.keep_email ?? r.keep_id.slice(0, 8)}</Link></p>
                <p className="mt-1 text-sm leading-relaxed text-black/60 dark:text-white/60">{day(r.done_at)}{Object.entries(r.counts ?? {}).map(([k, v]) => ` · ${T.t[k]?.[l] ?? k} ${v}`).join("")}</p>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">{r.status === "undone" ? `${T.undone[l]}: ${day(r.undone_at ?? r.done_at)}` : r.removed_at ? `${T.gone[l]}: ${day(r.removed_at)}` : `${T.ends[l]}: ${day(r.ends)}`}</p>
              </div>
              {r.status === "done" && !r.removed_at && r.old_id && <button type="button" disabled={pending} onClick={() => (sure === r.id ? undo(r.id) : setSure(r.id))} onBlur={() => setSure("")} className={`${btnGhost} w-full shrink-0 md:w-auto ${sure === r.id ? "!border-red-500 text-red-700 dark:text-red-300" : ""}`}>{sure === r.id ? T.sure[l] : T.undo[l]}</button>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-black/[0.06] pt-5 dark:border-white/10">
        <Field label={T.days[l]} className="w-full sm:w-72"><NumInput type="number" min={1} max={365} value={days} onChange={(e) => setDays(Math.min(365, Math.max(0, Math.round(Number(e.target.value) || 0))))} className={inputClass} /></Field>
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(days)}>{T.save[l]}</button><button type="button" disabled={pending} className={btnGhost} onClick={() => save(ACCOUNT_JOIN.days)}>{T.reset[l]}</button>
      </div>
    </Card></div>
  );
}
