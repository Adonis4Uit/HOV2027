"use client";
// G25 (switch «teamAccess»), Admin › Panels of the team: who of the team is signed in, on which device, since when, and a button to sign that device out (RPC team_access, team_access_end).
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { adminLang } from "@/lib/admin-print-text";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, Card } from "./ui";

type Row = { id: string; user: string; name: string; super: boolean; role: string; started: string; seen: string; agent: string; here: boolean };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = { title: l("Kto jest zalogowany", "Who is signed in", "Chi è entrato"), lead: l("Urządzenia zespołu z otwartą sesją. Jeśli czegoś nie rozpoznajesz, wyloguj je i zmień hasło.", "The devices of the team with an open session. If you do not recognise one, sign it out and change the password.", "I dispositivi del team con una sessione aperta. Se non ne riconosci uno, fallo uscire e cambia la password."), here: l("to urządzenie", "this device", "questo dispositivo"), since: l("Zalogowano", "Signed in", "Entrato"), seen: l("ostatnio", "last seen", "ultima volta"), out: l("Wyloguj", "Sign out", "Fai uscire"), sure: l("Tak, wyloguj", "Yes, sign out", "Sì, fai uscire"), done: l("Wylogowano", "Signed out", "Uscito"), none: l("Brak otwartych sesji.", "No open sessions.", "Nessuna sessione aperta."), more: l("Pokaż wszystkie", "Show all", "Mostra tutte"), late: l("Urządzenie traci dostęp najpóźniej w ciągu godziny.", "The device loses access within an hour at the latest.", "Il dispositivo perde l'accesso al massimo entro un'ora."), sup: l("super administrator", "super administrator", "super amministratore"), unknown: l("Nieznane urządzenie", "Unknown device", "Dispositivo sconosciuto") };
/** «Chrome, Android» from the long signature of the browser. */
export function deviceOf(a: string): string {
  const os = /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Windows/.test(a) ? "Windows" : /Mac OS X/.test(a) ? "Mac" : /CrOS/.test(a) ? "Chromebook" : /Linux/.test(a) ? "Linux" : "", b = /Edg\//.test(a) ? "Edge" : /OPR\//.test(a) ? "Opera" : /SamsungBrowser/.test(a) ? "Samsung Internet" : /Firefox|FxiOS/.test(a) ? "Firefox" : /; wv\)/.test(a) ? "HOV APP" : /Chrome|CriOS/.test(a) ? "Chrome" : /Safari/.test(a) ? "Safari" : "";
  return [b, os].filter(Boolean).join(", ");
}
export function TeamAccess() {
  const on = useFeature("teamAccess"), L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), [rows, setRows] = useState<Row[] | null>(null), [ask, setAsk] = useState(""), [all, setAll] = useState(false);
  const load = useCallback(async () => { const { data } = await supabaseBrowser().rpc("team_access" as never); setRows((data ?? []) as unknown as Row[]); }, []);
  useEffect(() => { if (on) void load(); }, [on, load]);
  if (!on || !rows) return null;
  const when = (d: string) => new Date(d).toLocaleString(L, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const end = async (id: string) => { const { data, error } = await supabaseBrowser().rpc("team_access_end" as never, { p_id: id } as never); setAsk(""); toast(error?.message ?? (data ? `${t("done")}. ${t("late")}` : t("none")), error ? "error" : "ok"); void load(); };
  return (
    <div className="mt-10"><Card title={t("title")}><p className="max-w-3xl text-[15.5px] leading-relaxed text-black/70 dark:text-white/70">{t("lead")}</p>
      {!rows.length && <p className="mt-4 text-[15px]">{t("none")}</p>}
      <ul className="mt-4">{(all ? rows : rows.slice(0, 8)).map((r) => <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-black/10 py-3.5 dark:border-white/10"><div className="min-w-0 flex-1 basis-64"><p className="text-[16px] font-medium">{r.name}{r.super && <span className="font-normal text-black/55 dark:text-white/55">, {t("sup")}</span>}</p><p className="text-[15px] text-black/65 dark:text-white/65">{deviceOf(r.agent) || t("unknown")}{r.here && ` · ${t("here")}`}. {t("since")} {when(r.started)}, {t("seen")} {when(r.seen)}</p></div>{!r.here && (ask === r.id ? <button type="button" onClick={() => void end(r.id)} className={btnDanger}>{t("sure")}</button> : <button type="button" onClick={() => setAsk(r.id)} className={btnGhost}>{t("out")}</button>)}</li>)}</ul>
      {rows.length > 8 && !all && <button type="button" onClick={() => setAll(true)} className={btnGhost}>{t("more")} ({rows.length})</button>}</Card></div>
  );
}
