"use client";
// Admin › Salon › Book club (H50): the book of every month. Grey is what House of Venus proposes; what is written here takes its place.
import { useFormatter, useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { type BookClub, houseBook, monthDate, monthKey, moveMonth, normalizeBookClub, type OwnBook } from "@/lib/book-club";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { sayL3 } from "@/lib/l3";
import { ImageUploader } from "./ImageUploader";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  title: l("Klub książki Wenus", "The Venus book club", "Il club del libro di Venere"), lead: l("Jedna książka na miesiąc i trzy pytania. House of Venus proponuje dwanaście tytułów; jeśli wpiszesz własny tytuł, reszta pól też jest Twoja.", "One book a month and three questions. House of Venus proposes twelve titles; if you write a title of your own, the other fields are yours too.", "Un libro al mese e tre domande. House of Venus propone dodici titoli; se scrivi un titolo tuo, anche gli altri campi sono tuoi."),
  now: l("Teraz", "Now", "Adesso"), mine: l("Twoja", "Yours", "Tuo"), house: l("Propozycja House of Venus", "Proposed by House of Venus", "Proposto da House of Venus"), t: l("Tytuł", "Title", "Titolo"), a: l("Kto napisał", "Written by", "Chi l'ha scritto"), y: l("Rok", "Year", "Anno"), why: l("Dlaczego ta książka", "Why this book", "Perché questo libro"), q: l("Pytanie", "Question", "Domanda"),
  cover: l("Okładka (jeśli masz do niej prawo; bez niej powstaje płócienna oprawa z tytułem)", "Cover (if you have the right to use it; without one, a cloth binding with the title is made)", "Copertina (se hai il diritto di usarla; senza, compare una rilegatura in tela con il titolo)"), up: l("Wgraj okładkę", "Upload a cover", "Carica una copertina"), save: l("Zapisz", "Save", "Salva"), back: l("Wróć do propozycji", "Back to the proposal", "Torna alla proposta"), saved: l("Zapisane", "Saved", "Salvato"), see: l("Otwórz klub", "Open the club", "Apri il club"),
};
export function BookClubEditor({ set, ai }: { set: BookClub; ai: boolean }) {
  const loc = useLocale(), L = adminLang(loc), t = (k: keyof typeof X) => X[k][L], fmt = useFormatter(), toast = useToast(), [busy, start] = useTransition(), first = monthKey(), [own, setOwn] = useState(set.own), [m, setM] = useState(first), [v, setV] = useState<OwnBook>(set.own[first] ?? {}), months = Array.from({ length: 12 }, (_, i) => moveMonth(first, i)), h = houseBook(m, loc), name = (k: string) => fmt.dateTime(monthDate(k), { month: "long", year: "numeric", timeZone: "UTC" });
  const pick = (k: string) => { setM(k); setV(own[k] ?? {}); }, put = (p: Partial<OwnBook>) => setV((x) => ({ ...x, ...p }));
  const store = (next: BookClub["own"]) => start(async () => { const clean = normalizeBookClub({ own: next }), r = await setSetting("book_club", clean); if (r.ok) { setOwn(clean.own); toast(t("saved")); } else toast(r.error, "error"); });
  return (
    <Card title={t("title")}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t("lead")}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <ul className="max-h-[680px] space-y-1.5 overflow-y-auto pr-1">{months.map((k, i) => <li key={k}><button type="button" aria-pressed={k === m} onClick={() => pick(k)} className={cn("block w-full rounded-xl border p-3.5 text-left transition-colors", k === m ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 hover:border-black/30 dark:border-white/12 dark:hover:border-white/35")}><span className="flex justify-between gap-3 text-[13px] opacity-65"><span className="first-letter:uppercase">{name(k)}</span><span>{i === 0 ? t("now") : own[k] ? t("mine") : ""}</span></span><span className={cn("mt-1 block text-[15px] leading-snug", !own[k]?.title && "opacity-60")}>{sayL3(own[k]?.title, loc) || sayL3(houseBook(k, loc).title, loc)}</span></button></li>)}</ul>
        <div className="space-y-6">
          <L3Field label={t("t")} value={v.title ?? {}} onChange={(title) => put({ title })} about="the title of a published book, as it is known in each language" max={120} placeholder={h.title as Record<"pl" | "en" | "it", string>} ai={ai} />
          <div className="grid gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]"><Field label={t("a")}><input value={v.author ?? ""} maxLength={80} placeholder={h.author} onChange={(e) => put({ author: e.target.value })} className={inputClass} /></Field><Field label={t("y")}><input value={v.year ?? ""} maxLength={12} placeholder={h.year} onChange={(e) => put({ year: e.target.value })} className={inputClass} /></Field></div>
          <L3Field label={t("why")} value={v.why ?? {}} onChange={(why) => put({ why })} about="why this book is the choice of the month of a book club of a boutique of pre-owned clothes and astrology" rows={3} max={600} placeholder={h.why as Record<"pl" | "en" | "it", string>} ai={ai} />
          {([0, 1, 2] as const).map((n) => <L3Field key={n} label={`${t("q")} ${n + 1}`} value={v.q?.[n] ?? {}} onChange={(x) => { const q = [v.q?.[0], v.q?.[1], v.q?.[2]] as NonNullable<OwnBook["q"]>; q[n] = x; put({ q }); }} about="a question for the readers of a book club" max={200} placeholder={h.q[n] as Record<"pl" | "en" | "it", string>} ai={ai} />)}
          <Field label={t("cover")}><ImageUploader value={v.cover ? [v.cover] : []} onChange={(x) => put({ cover: x[0] ?? "" })} folder="pages" max={1} labels={{ upload: t("up"), uploading: "…", help: "" }} /></Field>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => store({ ...own, [m]: v })} className={btnPrimary}>{t("save")}</button>{own[m] && <button type="button" disabled={busy} onClick={() => { setV({}); const rest = { ...own }; delete rest[m]; store(rest); }} className={btnGhost}>{t("back")}</button>}<Link href="/salon/books" className={btnGhost}>{t("see")}</Link></div>
        </div>
      </div>
    </Card>
  );
}
