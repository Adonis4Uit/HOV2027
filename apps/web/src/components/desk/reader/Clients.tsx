"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { AstroTable, type TableSpread } from "@/components/admin/AstroTable";
import { useToast } from "@/components/admin/Toaster";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { liveNew } from "@/lib/live";
import type { Person } from "@/lib/reading-table";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Chip, dBtn, dField, dGhost, dRows, l, Nothing } from "../kit";

type Row = { id: string; name: string; lang: string | null; date: string | null; time: string | null; city: string | null; city_id: number | null; tz: string | null; readings: { id: string; n: number; kind: string; status: string; at: string; done: string | null; note?: string | null }[]; tables: { code: string; at: string; status: string; q: string | null }[] };
const T = {
  find: l("Szukaj po imieniu", "Search by name", "Cerca per nome"), none: l("Jeszcze nikogo tu nie ma", "Nobody here yet", "Ancora nessuno"), noneT: l("Osoby pojawiają się po pierwszym odczycie albo stole na żywo.", "People appear after their first reading or live table.", "Le persone compaiono dopo la prima lettura o il primo tavolo dal vivo."),
  no: l("Nikt taki", "Nobody like that", "Nessuna persona con questo nome"), back: l("Wszystkie klientki", "All the clients", "Tutte le clienti"), born: l("Urodzona", "Born", "Nascita"), noBorn: l("Brak daty urodzenia w profilu", "No birth date in the profile", "Nessuna data di nascita nel profilo"), past: l("Odczyty", "Readings", "Letture"), tables: l("Stoły na żywo", "Live tables", "Tavoli dal vivo"),
  invite: l("Zaproś do stołu", "Invite to the table", "Invita al tavolo"), inviteT: l("Dostanie powiadomienie z linkiem. Możesz zacząć od razu albo wybrać dzień i godzinę.", "She receives a notice with the link. You can begin now or choose a day and an hour.", "Riceve un avviso con il link. Puoi cominciare subito o scegliere giorno e ora."), now: l("Zacznij teraz", "Begin now", "Comincia adesso"), at: l("Umów na ten termin", "Set this time", "Fissa per questa data"), when: l("Dzień i godzina", "Day and hour", "Giorno e ora"),
  open: l("Otwórz", "Open", "Apri"), written: l("napisany", "written", "scritta"), wait: l("do napisania", "to write", "da scrivere"), sky: l("Jej karty, liczby i niebo", "Her cards, numbers and sky", "Le sue carte, i numeri e il cielo"), note: l("Notatka", "Note", "Nota"), sent: l("Zaproszenie wysłane", "The invitation is sent", "Invito inviato"), bad: l("Nie udało się", "It did not work", "Non ha funzionato"), load: l("Wczytuję…", "Loading…", "Carico…"),
};

export function Clients({ kinds, spreads, cards }: { kinds: Record<string, string>; spreads: TableSpread[]; cards: string[] }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [list, setList] = useState<Row[] | null>(null), [q, setQ] = useState(""), [id, setId] = useState<string | null>(null), hit = finder(q);
  useEffect(() => { void supabaseBrowser().rpc("desk_clients" as never).then(({ data }) => { setList((data as unknown as Row[]) ?? []); setId(new URLSearchParams(location.search).get("c")); }); }, []);
  if (!list) return <p role="status" className="animate-pulse text-[17px] opacity-75">{t("load")}</p>;
  if (!list.length) return <Nothing title={t("none")} text={t("noneT")} />;
  const one = list.find((x) => x.id === id); if (one) return <One key={one.id} r={one} {...{ kinds, spreads, cards, t, L }} back={() => setId(null)} />;
  const shown = list.filter((x) => !hit || hit(x.name)), date = (x: string) => new Date(x).toLocaleDateString(L, { day: "numeric", month: "long", year: "numeric" });
  return (
    <div>
      <label className="relative block max-w-md"><span className="sr-only">{t("find")}</span><Icon name="search" className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 opacity-60" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} className={cn(dField, "pl-12")} /></label>
      {shown.length ? <ul className={cn(dRows, "mt-6")}>{shown.map((x) => { const last = [...x.readings.map((r) => r.at), ...x.tables.map((r) => r.at)].sort().at(-1); return <li key={x.id}><button type="button" onClick={() => { setId(x.id); scrollTo(0, 0); }} className="group flex w-full items-center gap-5 py-5 text-left"><span className="min-w-0 flex-1"><span className="block font-display text-[1.5rem] leading-tight">{x.name}</span><span className="mt-1 block text-[16px] opacity-75">{t("past")}: {x.readings.length} · {t("tables")}: {x.tables.length}{last ? ` · ${date(last)}` : ""}</span></span><Icon name="arrow" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" /></button></li>; })}</ul> : <p className="mt-6 text-[17px]">{t("no")}</p>}
    </div>
  );
}

function One({ r, kinds, spreads, cards, back, t, L }: { r: Row; kinds: Record<string, string>; spreads: TableSpread[]; cards: string[]; back: () => void; t: (k: keyof typeof T) => string; L: "pl" }) {
  const toast = useToast(), router = useRouter(), [ask, setAsk] = useState(false), [when, setWhen] = useState(""), [busy, setBusy] = useState(false), [city, setCity] = useState<Person["city"]>(null);
  useEffect(() => { if (!r.city_id) return; let off = false; void fetch(`/api/cities?id=${r.city_id}`).then((x) => x.json()).then((j: { cities?: Person["city"][] }) => { if (!off) setCity(j.cities?.[0] ?? null); }, () => {}); return () => { off = true; }; }, [r.city_id]);
  const date = (x: string) => new Date(x.length === 10 ? `${x}T12:00:00` : x).toLocaleDateString(L, { day: "numeric", month: "long", year: "numeric" });
  const go = async (at?: string) => { setBusy(true); const x = await liveNew("reader", { n: 3, spread: "ppf" }, (r.lang as "pl") ?? "pl", { for: r.id, at: at ? new Date(at).toISOString() : undefined }); setBusy(false); if (!x) { toast(t("bad"), "error"); return; } if (at) { toast(t("sent"), "ok"); setAsk(false); } else router.push(`/desk/reader/live?t=${x.code}`); };
  const who: Person = { name: r.name, date: r.date ?? "", time: city ? (r.time ?? "") : "", city };
  return (
    <div>
      <button type="button" onClick={back} className="inline-flex min-h-11 items-center gap-2 text-[16px] underline-offset-4 hover:underline"><span aria-hidden>←</span>{t("back")}</button>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-5"><div><h2 className="font-display text-[clamp(2rem,5vw,3rem)] leading-none">{r.name}</h2><p className="mt-3 text-[17px] opacity-80">{r.date ? `${t("born")}: ${[date(r.date), r.time, r.city].filter(Boolean).join(", ")}` : t("noBorn")}</p></div><button type="button" onClick={() => setAsk(!ask)} aria-expanded={ask} className={dBtn}><Icon name="users" className="h-5 w-5" />{t("invite")}</button></div>
      {ask && <div className="mt-6 rounded-[22px] border border-black/12 p-6 dark:border-white/15"><p className="max-w-xl text-[16.5px] leading-relaxed">{t("inviteT")}</p><div className="mt-5 flex flex-wrap items-end gap-3"><button type="button" disabled={busy} onClick={() => void go()} className={dBtn}>{t("now")}</button><label className="block text-[15px]">{t("when")}<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={cn(dField, "mt-1.5")} /></label><button type="button" disabled={busy || !when} onClick={() => void go(when)} className={dGhost}>{t("at")}</button></div></div>}
      <div className="mt-10 grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section>
          <h3 className="font-display text-[1.7rem]">{t("past")}</h3>
          <ul className={cn(dRows, "mt-3")}>{r.readings.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"><span className="min-w-0 flex-1"><span className="block text-[16.5px]">{kinds[x.kind] ?? x.kind} · #{x.n}</span><span className="block text-[15px] opacity-75">{date(x.at)}</span>{x.note && <span className="mt-1 block text-[15px]">{t("note")}: {x.note}</span>}</span>{x.status === "paid" && <Chip tone={x.done ? "ok" : "soon"}>{t(x.done ? "written" : "wait")}</Chip>}<Link href={x.done ? `/readings/view/${x.id}` : `/admin/readings?write=${x.n}#r-${x.n}`} target={x.done ? "_blank" : undefined} className="min-h-11 content-center text-[16px] underline underline-offset-4">{t("open")}</Link></li>)}</ul>
          {!!r.tables.length && <><h3 className="mt-10 font-display text-[1.7rem]">{t("tables")}</h3><ul className={cn(dRows, "mt-3")}>{r.tables.map((x) => <li key={x.code} className="py-4 text-[16.5px]">{date(x.at)}{x.q && <span className="mt-0.5 block text-[15.5px] opacity-75">{x.q}</span>}</li>)}</ul></>}
        </section>
        <section><h3 className="mb-5 font-display text-[1.7rem]">{t("sky")}</h3><AstroTable key={city ? "c" : "n"} view who={who} lang={L} first={r.date ? "sky" : "cards"} spreads={spreads} cards={cards} question="" onPut={() => {}} /></section>
      </div>
    </div>
  );
}
