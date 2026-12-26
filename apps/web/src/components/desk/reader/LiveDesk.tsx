"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { liveMine, type LiveRow } from "@/lib/live";
import { atTable, type StaffCard } from "@/lib/staff";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Chip, dBtn, dRows, l } from "../kit";

const T = {
  here: l("Jesteś przy stole", "You are at the table", "Sei al tavolo"), hereT: l("Klientki widzą, że możesz czytać teraz. Dostaniesz powiadomienie, gdy ktoś usiądzie.", "Clients see that you can read now. You will be told when somebody sits down.", "Le clienti vedono che puoi leggere adesso. Ricevi un avviso quando qualcuno si siede."), away: l("Nie jesteś przy stole", "You are not at the table", "Non sei al tavolo"), awayT: l("Usiądź, a przez dwie godziny klientki zobaczą, że możesz czytać na żywo.", "Sit down and for two hours clients will see that you can read live.", "Siediti e per due ore le clienti vedranno che puoi leggere dal vivo."), sit: l("Siadam przy stole", "I sit at the table", "Mi siedo al tavolo"), up: l("Wstaję", "I get up", "Mi alzo"), off: l("Stół na żywo włącza się w Administracji: Panele zespołu, Twoje imię, «Czyta przy stole na żywo».", "The live table is switched on in the administration: Panels of the team, your name, «Reads at the live table».", "Il tavolo dal vivo si accende nell'amministrazione: Pannelli del team, il tuo nome, «Legge al tavolo dal vivo»."),
  wait: l("Czekają teraz", "Waiting now", "In attesa adesso"), none: l("Nikt nie czeka. Lista odświeża się sama.", "Nobody is waiting. The list refreshes by itself.", "Nessuno in attesa. L'elenco si aggiorna da solo."), old: l("Zakończone", "Finished", "Conclusi"), go: l("Usiądź z nią", "Sit with her", "Siediti con lei"), back: l("Wróć", "Go back", "Torna"), booked: l("Umówiony", "Booked", "Fissato"), test: l("Próba", "Trial", "Prova"), read: l("Odczyt", "The reading", "La lettura"), cards: l("kart na stole: {n}", "cards on the table: {n}", "carte sul tavolo: {n}"), noQ: l("Bez pytania", "No question", "Senza domanda"), bad: l("Nie udało się", "It did not work", "Non ha funzionato"), invite: l("Zaproś klientkę", "Invite a client", "Invita una cliente"),
};
export function LiveDesk({ card }: { card: StaffCard | null }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T, n?: number) => (T[k][L] ?? T[k].en).replace("{n}", String(n ?? "")), toast = useToast(), [c, setC] = useState(card), [rows, setRows] = useState<LiveRow[] | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { let off = false; const ask = () => void liveMine(true).then((x) => { if (!off) setRows(x); }); ask(); const id = window.setInterval(() => { if (document.visibilityState === "visible") ask(); }, 6000); return () => { off = true; clearInterval(id); }; }, []);
  const here = !!c && atTable(c), sit = async () => { setBusy(true); const { data, error } = await supabaseBrowser().rpc("staff_card_mine" as never, { p_here: !here } as never); setBusy(false); if (error) toast(t("bad"), "error"); else setC(data as unknown as StaffCard); };
  const open = rows?.filter((r) => r.status === "wait" || r.status === "open") ?? [], old = rows?.filter((r) => r.status === "done" || r.status === "closed") ?? [], when = (x: string) => new Date(x).toLocaleString(L, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <div>
      <section className="grid items-center gap-6 rounded-[24px] bg-[var(--desk)] p-6 text-[#FBF3E8] sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8"><div><h2 className="flex items-center gap-3 font-display text-[1.8rem] leading-tight"><span aria-hidden className={cn("h-3 w-3 rounded-full", here ? "bg-[#6FCF97]" : "bg-white/35")} />{t(here ? "here" : "away")}</h2><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed opacity-85">{t(!c?.live ? "off" : here ? "hereT" : "awayT")}</p></div>{c?.live && <button type="button" disabled={busy} onClick={() => void sit()} className="min-h-13 rounded-full bg-[#E8C27A] px-7 text-[16.5px] text-[#1A0A14] disabled:opacity-50">{t(here ? "up" : "sit")}</button>}</section>
      <div className="mt-12 flex flex-wrap items-end justify-between gap-4"><h2 className="font-display text-[1.9rem] leading-tight">{t("wait")}</h2><Link href="/desk/reader/clients" className="inline-flex min-h-11 items-center gap-2 text-[16px] underline underline-offset-4"><Icon name="users" className="h-4 w-4" />{t("invite")}</Link></div>
      {open.length ? <ul className={cn(dRows, "mt-3")}>{open.map((r) => <li key={r.code} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5"><div className="min-w-0 flex-1 basis-64"><p className="font-display text-[1.5rem] leading-tight">{r.who}</p><p className="mt-1 text-[16px] leading-relaxed">{r.q || t("noQ")}</p><p className="mt-1.5 flex flex-wrap items-center gap-2 text-[15px] opacity-85">{r.test && <Chip>{t("test")}</Chip>}{r.at ? `${t("booked")}: ${when(r.at)}` : when(r.created)}{r.cards > 0 && ` · ${t("cards", r.cards)}`}</p></div><Link href={`/desk/reader/live?t=${r.code}`} className={dBtn}>{t(r.mine ? "back" : "go")}</Link></li>)}</ul> : <p className="mt-3 text-[17px] opacity-75">{t("none")}</p>}
      {!!old.length && <><h2 className="mt-12 font-display text-[1.9rem] leading-tight">{t("old")}</h2><ul className={cn(dRows, "mt-3")}>{old.map((r) => <li key={r.code} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4"><span className="min-w-0 flex-1 text-[16.5px]">{r.who}<span className="block text-[15px] opacity-75">{when(r.closed ?? r.created)}</span></span>{r.reading && <Link href={`/readings/view/${r.reading}`} target="_blank" className="min-h-11 content-center text-[16px] underline underline-offset-4">{t("read")}</Link>}</li>)}</ul></>}
    </div>
  );
}
