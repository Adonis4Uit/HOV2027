"use client";
// Admin › Notifications › On your phone (idea 46, switch «staffPush»): this device on or off and what is worth a ring, for the person signed in.
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { pushOn, pushState, pushTest, pushWay, readKept, type PushWay } from "@/lib/push";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

export const STAFF_PUSH = ["order", "reading", "app_order", "question", "request", "withdrawal", "privacy", "report", "review", "member", "subscriber", "plan", "piece_question", "reader_letter", "contact", "site_check", "site_links", "book", "style", "live"] as const;
const T = {
  it: { title: "Ordini e messaggi sul tuo telefono", lead: "Una notifica vera, anche con il sito chiuso. Vale solo per te: ogni persona del team sceglie le sue.", kinds: { order: "Nuovo ordine", reading: "Lettura ordinata", app_order: "Acquisto nella HOV APP", question: "Domanda di una cliente", request: "Richiesta a House of Venus (ricerca, permuta, visita)", withdrawal: "Recesso da un ordine", privacy: "Richiesta sui dati personali", report: "Segnalazione nel Salotto", review: "Nuova recensione", member: "Nuova cliente iscritta", subscriber: "Iscrizione alla newsletter", plan: "Una cosa programmata non è riuscita", piece_question: "Domanda su un capo", reader_letter: "Lettera di una cliente", contact: "Messaggio dalla chat", site_check: "Qualcosa non va sul sito", site_links: "Link rotti sul sito", book: "Libro ordinato", style: "Stilista: ordine, questionario o messaggio", live: "Qualcuno chiede il tavolo dal vivo" }, ring: "Avvisami per", go: "Attiva su questo dispositivo", on: "Questo dispositivo è attivo.", off: "Questo dispositivo non riceve ancora notifiche.", test: "Prova adesso", ok: "Inviata: dovrebbe arrivare tra pochi secondi.", wait: "Aspetta dieci secondi e riprova.", err: "Non è partita. Riprova tra poco.", saved: "Scelta salvata", none: "Non hai scelto niente: il telefono resta in silenzio.", way: { web: "", native: "Nell'app Android le notifiche del team non arrivano ad app chiusa. Apri houseofvenus.pl in Chrome sul telefono, entra e attivale da qui.", iphone: "Su iPhone e iPad: apri il sito in Safari, Condividi › Aggiungi alla schermata Home, poi apri House of Venus da lì e attivale da questa pagina.", update: "Aggiorna l'app Android, oppure apri il sito in Chrome e attivale da qui.", none: "Questo browser non può riceverle. Prova con Chrome, Edge o Firefox, non in finestra privata." }, e: { denied: "Le notifiche sono bloccate per questo sito: sbloccale dalle impostazioni del browser e riprova.", auth: "Esci, entra di nuovo e riprova.", net: "Manca la connessione. Riprova.", blocked: "Il browser non le permette. Prova con Chrome." } },
  en: { title: "Orders and messages on your phone", lead: "A real notification, also with the site closed. It is only for you: every person of the team chooses her own.", kinds: { order: "New order", reading: "Reading ordered", app_order: "Purchase in the HOV APP", question: "Question from a client", request: "Request to House of Venus (hunt, trade-in, visit)", withdrawal: "Withdrawal from an order", privacy: "Privacy request", report: "Report in the Salon", review: "New review", member: "New member", subscriber: "Newsletter sign-up", plan: "Something planned did not work", piece_question: "Question about a piece", reader_letter: "Letter from a client", contact: "Message from the chat", site_check: "Something is wrong on the site", site_links: "Broken links on the site", book: "Book ordered", style: "Stylist: order, survey or message", live: "Somebody asks for the live table" }, ring: "Tell me about", go: "Switch on for this device", on: "This device is on.", off: "This device does not receive notifications yet.", test: "Try it now", ok: "Sent: it should arrive in a few seconds.", wait: "Wait ten seconds and try again.", err: "It did not leave. Try again shortly.", saved: "Choice saved", none: "Nothing chosen: the phone stays silent.", way: { web: "", native: "In the Android app the team's notifications do not arrive while the app is closed. Open houseofvenus.pl in Chrome on the phone, sign in and switch them on here.", iphone: "On iPhone and iPad: open the site in Safari, Share › Add to Home Screen, then open House of Venus from there and switch them on from this page.", update: "Update the Android app, or open the site in Chrome and switch them on here.", none: "This browser cannot receive them. Try Chrome, Edge or Firefox, not in a private window." }, e: { denied: "Notifications are blocked for this site: allow them in the settings of the browser and try again.", auth: "Sign out, sign in again and try once more.", net: "No connection. Try again.", blocked: "The browser does not allow them. Try Chrome." } },
  pl: { title: "Zamówienia i wiadomości na Twoim telefonie", lead: "Prawdziwe powiadomienie, także gdy strona jest zamknięta. Tylko dla Ciebie: każda osoba z zespołu wybiera swoje.", kinds: { order: "Nowe zamówienie", reading: "Zamówiony odczyt", app_order: "Zakup w HOV APP", question: "Pytanie klientki", request: "Prośba do House of Venus (poszukiwania, wymiana, wizyta)", withdrawal: "Odstąpienie od zamówienia", privacy: "Prośba o dane osobowe", report: "Zgłoszenie w Salonie", review: "Nowa opinia", member: "Nowa klientka", subscriber: "Zapis do newslettera", plan: "Coś zaplanowanego się nie udało", piece_question: "Pytanie o ubranie", reader_letter: "List od klientki", contact: "Wiadomość z czatu", site_check: "Coś nie działa na stronie", site_links: "Zerwane linki na stronie", book: "Zamówiona książka", style: "Stylistka: zamówienie, ankieta albo wiadomość", live: "Ktoś prosi o stół na żywo" }, ring: "Powiadamiaj mnie o", go: "Włącz na tym urządzeniu", on: "To urządzenie jest włączone.", off: "To urządzenie nie dostaje jeszcze powiadomień.", test: "Wypróbuj teraz", ok: "Wysłane: powinno dojść za kilka sekund.", wait: "Poczekaj dziesięć sekund i spróbuj ponownie.", err: "Nie wyszło. Spróbuj za chwilę.", saved: "Wybór zapisany", none: "Nic nie wybrano: telefon milczy.", way: { web: "", native: "W aplikacji na Androida powiadomienia zespołu nie przychodzą, gdy aplikacja jest zamknięta. Otwórz houseofvenus.pl w Chrome na telefonie, zaloguj się i włącz je tutaj.", iphone: "Na iPhonie i iPadzie: otwórz stronę w Safari, Udostępnij › Dodaj do ekranu początkowego, potem otwórz stamtąd House of Venus i włącz je na tej stronie.", update: "Zaktualizuj aplikację na Androida albo otwórz stronę w Chrome i włącz je tutaj.", none: "Ta przeglądarka nie może ich odbierać. Spróbuj w Chrome, Edge albo Firefox, nie w oknie prywatnym." }, e: { denied: "Powiadomienia są zablokowane dla tej strony: zezwól na nie w ustawieniach przeglądarki i spróbuj ponownie.", auth: "Wyloguj się, zaloguj i spróbuj ponownie.", net: "Brak połączenia. Spróbuj ponownie.", blocked: "Przeglądarka na to nie pozwala. Spróbuj w Chrome." } },
};

export function StaffPushCard({ chosen, liveOff }: { chosen: string[]; /** The live table tells whoever can read by itself, unless she has switched it off. */ liveOff?: boolean }) {
  const loc = useLocale() as keyof typeof T, t = T[loc] ?? T.en, locale = useLocale(), { user } = useAuth(), toast = useToast();
  const [way, setWay] = useState<PushWay | null>(null), [state, setState] = useState<"on" | "off" | "denied">("off"), [list, setList] = useState([...chosen.filter((k) => k !== "live"), ...(liveOff ? [] : ["live"])]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => { setWay(pushWay()); setState(await pushState()); }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (next: string[]) => {
    if (!user) return false;
    const old = list; setList(next);
    const { error } = await supabaseBrowser().from("admin_prefs").upsert({ user_id: user.id, push: next.filter((k) => k !== "live"), live_off: !next.includes("live"), updated_at: new Date().toISOString() } as never);
    if (error) { setList(old); toast(error.message, "error"); return false; }
    toast(t.saved); return true;
  };
  const turnOn = async () => {
    if (!user) return; setBusy(true); setMsg("");
    const e = await pushOn(user.id, locale, readKept()?.all);
    if (e) setMsg(t.e[e]); else if (!list.some((k) => k !== "live")) await save(["order", "reading", "question", "request", "withdrawal", "privacy", ...(list.includes("live") ? ["live"] : [])]);
    await load(); setBusy(false);
  };
  const test = async () => { setBusy(true); const r = await pushTest(false); setMsg(t[r]); setBusy(false); };
  return (
    <Card title={t.title} className="mb-8">
      <p className="max-w-3xl text-sm leading-relaxed text-black/65 dark:text-white/65">{t.lead}</p>
      {way && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {way === "web" ? <><span className="flex items-center gap-2.5 text-[15px]"><span aria-hidden className={cn("h-3 w-3 rounded-full", state === "on" ? "bg-emerald-500" : "bg-black/20 dark:bg-white/25")} />{state === "on" ? t.on : t.off}</span>{state === "on" ? <button type="button" disabled={busy} onClick={() => void test()} className={btnGhost}>{t.test}</button> : <button type="button" disabled={busy} onClick={() => void turnOn()} className={btnPrimary}>{t.go}</button>}</> : <p className="max-w-2xl text-[15px] leading-relaxed">{t.way[way]}</p>}
        </div>
      )}
      <p role="status" className={cn("text-[15px] leading-relaxed", (msg || state === "denied") && "mt-3")}>{msg || (state === "denied" ? t.e.denied : "")}</p>
      <fieldset className="mt-6"><legend className="mb-1 text-sm font-medium">{t.ring}</legend>
        <div className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">{STAFF_PUSH.map((k) => <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] leading-snug"><input type="checkbox" checked={list.includes(k)} onChange={(e) => void save(e.target.checked ? [...list, k] : list.filter((x) => x !== k))} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{t.kinds[k]}</label>)}</div>
        {!list.length && <p className="mt-2 text-sm text-black/60 dark:text-white/60">{t.none}</p>}
      </fieldset>
    </Card>
  );
}
