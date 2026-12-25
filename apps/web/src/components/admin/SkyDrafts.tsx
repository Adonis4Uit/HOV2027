"use client";
import { useFormatter, useLocale } from "next-intl";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { saveArticle } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { SkyDraft } from "@/lib/sky-drafts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type Lg = "pl" | "en" | "it";
const T = {
  pl: {
    lead: "Na każdy Księżyc, zaćmienie i zmianę znaku czekają trzy gotowe teksty: post, List i zdanie na pasek. Nic nie wychodzi samo: wybierasz, poprawiasz, zapisujesz.", open: "Otwórz teksty", close: "Zamknij", post: "Post", letter: "List", strip: "Pasek na górze", lang: "Język tekstu", copy: "Kopiuj", copied: "Skopiowane",
    toCal: "Do kalendarza redakcji", toCalOk: "Zapisane w kalendarzu jako szkic", cal: "Kalendarz", toJ: "Szkic do Dziennika", toJOk: "Szkic czeka w Dzienniku", toL: "Utwórz szkic Listu", toLOk: "Szkic Listu gotowy", seeL: "Otwórz List", toS: "Pokaż tego dnia", toSOk: "Pasek zaplanowany na cały dzień", done: "Gotowe", today: "dzisiaj", days: { one: "za 1 dzień", few: "za {n} dni" }, has: "Przygotowane: {x}",
    hP: "Tekst pod zdjęcie, w trzech językach. W kalendarzu redakcji czeka na dzień wydarzenia.", hL: "Ten sam tekst co w poście, z tytułem i przyciskiem. Powstaje szkic, który możesz zmienić. Wychodzi dopiero, gdy go wyślesz.", hS: "Zdanie nad menu od północy do końca dnia, potem wraca to, co było.", none: "W najbliższych tygodniach niebo jest spokojne.", slug: "Taki szkic już jest w Dzienniku.",
  },
  en: {
    lead: "For every moon, eclipse and change of sign there are three texts ready: a post, a Letter and the sentence of the strip. Nothing leaves by itself: you choose, correct and save.", open: "Open the texts", close: "Close", post: "Post", letter: "Letter", strip: "Strip at the top", lang: "Language of the text", copy: "Copy", copied: "Copied",
    toCal: "To the editorial calendar", toCalOk: "Saved in the calendar as a draft", cal: "Calendar", toJ: "Draft for the Journal", toJOk: "The draft waits in the Journal", toL: "Make a draft of the Letter", toLOk: "The draft of the Letter is ready", seeL: "Open the Letter", toS: "Show it that day", toSOk: "The strip is planned for the whole day", done: "Done", today: "today", days: { one: "in 1 day", few: "in {n} days" }, has: "Prepared: {x}",
    hP: "The words for a picture, in three languages. In the editorial calendar they wait for the day.", hL: "The same words as the post, with a title and a button. It makes a draft you can change. It leaves only when you send it.", hS: "A sentence above the menu from midnight to the end of the day, then what was there comes back.", none: "The sky is quiet in the next weeks.", slug: "This draft is already in the Journal.",
  },
  it: {
    lead: "Per ogni luna, eclissi e cambio di segno ci sono tre testi pronti: un post, una Lettera e la frase della striscia. Niente parte da solo: scegli, correggi e salvi tu.", open: "Apri i testi", close: "Chiudi", post: "Post", letter: "Lettera", strip: "Striscia in alto", lang: "Lingua del testo", copy: "Copia", copied: "Copiato",
    toCal: "Nel calendario editoriale", toCalOk: "Salvato nel calendario come bozza", cal: "Calendario", toJ: "Bozza per il Diario", toJOk: "La bozza aspetta nel Diario", toL: "Crea la bozza della Lettera", toLOk: "La bozza della Lettera è pronta", seeL: "Apri la Lettera", toS: "Mostrala quel giorno", toSOk: "La striscia è programmata per tutto il giorno", done: "Fatto", today: "oggi", days: { one: "fra 1 giorno", few: "fra {n} giorni" }, has: "Già preparati: {x}",
    hP: "Le parole per una foto, in tre lingue. Nel calendario editoriale aspettano il giorno giusto.", hL: "Le stesse parole del post, con titolo e pulsante. Nasce una bozza che puoi cambiare. Parte solo quando la spedisci tu.", hS: "Una frase sopra il menu da mezzanotte a fine giornata, poi torna quella di prima.", none: "Nelle prossime settimane il cielo è tranquillo.", slug: "Questa bozza c'è già nel Diario.",
  },
};
export type SkyDone = Record<string, { post?: boolean; letter?: string; strip?: boolean }>;
/** Midnight of a day in Warsaw, as an instant. */
function warsawMidnight(day: string, add = 0): Date {
  const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + add);
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", hour: "2-digit", hour12: false }).format(d)) % 24;
  return new Date(d.getTime() - h * 3600_000);
}

/** Admin › Plan › From the sky (idea B43, switch «skyDrafts»): the drafts made by lib/sky-drafts.ts, and where to put them. */
export function SkyDrafts({ drafts, done, boss, write, letters }: { drafts: SkyDraft[]; done: SkyDone; boss: boolean; write: boolean; letters: boolean }) {
  const loc = useLocale() as Lg, t = T[loc] ?? T.en, fmt = useFormatter(), toast = useToast(), router = useRouter();
  const [open, setOpen] = useState(drafts[0]?.id ?? ""), [lg, setLg] = useState<Lg>(loc), [made, setMade] = useState(done), [busy, setBusy] = useState("");
  const mark = (id: string, p: SkyDone[string]) => setMade((x) => ({ ...x, [id]: { ...x[id], ...p } }));
  const copy = async (s: string) => { try { await navigator.clipboard.writeText(s); toast(t.copied); } catch { toast("—", "error"); } };
  const run = async (k: string, f: () => PromiseLike<{ error: { message: string } | null }>, ok: string, then?: () => void) => { setBusy(k); const { error } = await f(); setBusy(""); toast(error ? error.message : ok, error ? "error" : undefined); if (!error) then?.(); };
  const post = (d: SkyDraft) => run(`p${d.id}`, () => supabaseBrowser().from("editorial_items").insert({ day: d.day, kind: "social", title: d.name[loc].slice(0, 160), note: (["pl", "en", "it"] as const).map((g) => `${g.toUpperCase()}\n${d.text[g]}`).join("\n\n"), status: "draft", link: d.href }), t.toCalOk, () => mark(d.id, { post: true }));
  const strip = (d: SkyDraft) => run(`s${d.id}`, () => supabaseBrowser().from("planned_changes" as never).insert({ what: "banner", label: d.name[loc].slice(0, 200), data: { ...d.strip, sky: d.id }, at: new Date(Math.max(warsawMidnight(d.day).getTime(), Date.now())).toISOString(), back_at: warsawMidnight(d.day, 1).toISOString() } as never), t.toSOk, () => { mark(d.id, { strip: true }); router.refresh(); });
  const letter = async (d: SkyDraft) => {
    setBusy(`l${d.id}`);
    const { data, error } = await supabaseBrowser().from("house_letters" as never).insert({ grp: "letter", title: d.title, body: d.text, button: d.button, href: d.href } as never).select("id").single();
    setBusy(""); toast(error ? error.message : t.toLOk, error ? "error" : undefined); if (data) mark(d.id, { letter: (data as { id: string }).id });
  };
  const journal = async (d: SkyDraft) => {
    setBusy(`j${d.id}`);
    const first = (s: string) => s.split("\n\n")[1] ?? "", each = (f: (g: Lg) => string) => ({ pl: f("pl"), en: f("en"), it: f("it") });
    const r = await saveArticle({ category: "Transit", cover: "", author: "House of Venus", title: d.title, excerpt: each((g) => first(d.text[g])), body: d.text, status: "draft", published_at: null, slug: `${d.name.en} ${d.day}` });
    setBusy(""); toast(r.ok ? t.toJOk : r.error === "slug" ? t.slug : r.error, r.ok ? undefined : "error");
  };
  if (!drafts.length) return <Card><p className="text-[15px]">{t.none}</p></Card>;
  const away = (day: string) => { const n = Math.round((Date.parse(day) - Date.parse(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }))) / 86_400_000); return n <= 0 ? t.today : n === 1 ? t.days.one : t.days.few.replace("{n}", String(n)); };
  const box = "rounded-lg border border-black/8 p-4 dark:border-white/12", words = "mt-3 text-[15px] leading-relaxed whitespace-pre-line", acts = "mt-4 flex flex-wrap items-center gap-2";
  return (
    <div className="space-y-4">
      <p className="max-w-prose text-[15px] leading-relaxed text-black/70 dark:text-white/70">{t.lead}</p>
      <ul className="space-y-3">
        {drafts.map((d) => {
          const on = open === d.id, m = made[d.id] ?? {}, has = [m.post && t.post, m.letter && t.letter, m.strip && t.strip].filter(Boolean).join(", ");
          return (
            <li key={d.id}>
              <Card className="!p-0">
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : d.id)} className="flex w-full items-center justify-between gap-4 p-5 text-left md:px-6">
                  <span className="min-w-0"><span className="block text-[13px] text-black/60 first-letter:uppercase dark:text-white/60">{fmt.dateTime(new Date(d.at), { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Warsaw" })}, {away(d.day)}</span><span className="mt-0.5 block font-display text-2xl leading-tight">{d.name[loc]}</span>{has && <span className="mt-1 block text-[13px] text-[#8A6A33] dark:text-[#D9B978]">{t.has.replace("{x}", has.toLowerCase())}</span>}</span>
                  <span aria-hidden className={cn("shrink-0 text-xl transition-transform", on && "rotate-45")}>+</span><span className="sr-only">{on ? t.close : t.open}</span>
                </button>
                {on && (
                  <div className="space-y-4 px-5 pb-5 md:px-6 md:pb-6">
                    <div role="group" aria-label={t.lang} className="flex gap-2">{(["pl", "en", "it"] as const).map((g) => <button key={g} type="button" aria-pressed={lg === g} onClick={() => setLg(g)} className={cn("min-h-10 rounded-full px-4 text-sm uppercase", lg === g ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/[0.05] dark:bg-white/10")}>{g}</button>)}</div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <section className={box}>
                        <h3 className="font-display text-xl">{t.post}</h3><p className="mt-1 text-[13px] text-black/60 dark:text-white/60">{t.hP}</p>
                        <p lang={lg} className={words}>{d.text[lg]}</p>
                        <div className={acts}>{m.post ? <Link href="/admin/extras?tab=cal" className={btnGhost}>✓ {t.cal}</Link> : <button type="button" disabled={busy === `p${d.id}`} className={btnPrimary} onClick={() => void post(d)}>{t.toCal}</button>}<button type="button" className={btnGhost} onClick={() => void copy(d.text[lg])}>{t.copy}</button>{write && <button type="button" disabled={busy === `j${d.id}`} className={btnGhost} onClick={() => void journal(d)}>{t.toJ}</button>}</div>
                      </section>
                      <div className="space-y-4">
                        {letters && <section className={box}>
                          <h3 className="font-display text-xl">{t.letter}</h3><p className="mt-1 text-[13px] text-black/60 dark:text-white/60">{t.hL}</p>
                          <p lang={lg} className={words}><b className="font-medium">{d.title[lg]}</b>{"\n"}{d.button[lg]} →</p>
                          <div className={acts}>{m.letter ? <Link href={`/admin/letters?l=${m.letter}`} className={btnPrimary}>{t.seeL}</Link> : <button type="button" disabled={busy === `l${d.id}`} className={btnPrimary} onClick={() => void letter(d)}>{t.toL}</button>}</div>
                        </section>}
                        <section className={box}>
                          <h3 className="font-display text-xl">{t.strip}</h3><p className="mt-1 text-[13px] text-black/60 dark:text-white/60">{t.hS}</p>
                          <p lang={lg} className="mt-3 rounded border border-transparent bg-[#17151A] px-4 py-3 text-center dark:border-white/15 text-[14px] leading-snug text-[#F4EEE4]">{d.strip[lg]}</p>
                          <div className={acts}>{boss && <button type="button" disabled={m.strip || busy === `s${d.id}`} className={btnPrimary} onClick={() => void strip(d)}>{m.strip ? `✓ ${t.done}` : t.toS}</button>}<button type="button" className={btnGhost} onClick={() => void copy(d.strip[lg])}>{t.copy}</button></div>
                        </section>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
