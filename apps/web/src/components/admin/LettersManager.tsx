"use client";
import { useFormatter, useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { askAi, jsonOf } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { type Design, letterVars, renderEmail } from "@/lib/emails/house-emails";
import { type Counts, GROUP_TEXT, GROUPS, type GroupPerson, type Letter, SIGN_GROUP, startLetter } from "@/lib/letters";
import type { PickPiece } from "@/lib/plan";
import { setSetting } from "@/lib/save-setting";
import type { SignWords } from "@/lib/sky-drafts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CsvButton } from "./CsvButton";
import { ImageUploader } from "./ImageUploader";
import { PiecePick } from "./PiecePick";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

type Lg = "pl" | "en" | "it";
const LGS: Lg[] = ["pl", "en", "it"], NAMES = { pl: "Polish", en: "English", it: "Italian" };
const T = {
  pl: {
    groups: "Grupy", signs: "Według znaku Wenus", letters: "Listy", noLetters: "Nie ma jeszcze żadnego Listu. Otwórz grupę i napisz pierwszy.", write: "Napisz do tej grupy", who: "Osoby", nobody: "Teraz nie ma tu nikogo.", all: "Pokaż wszystkie", csv: "Pobierz CSV", gets: "dostaje Listy", notGets: "nie prosiła o Listy", got: "{l} z {n} dostanie List", gotNote: "Pozostałe osoby nie poprosiły o Listy, więc do nich nic nie wychodzi.", noName: "Bez imienia",
    st: { draft: "Szkic", sending: "Wychodzi", sent: "Wysłany", stopped: "Zatrzymany" }, back: "Wszystkie grupy i Listy", to: "Do kogo", nTo: "Osoby, które go dostaną: {n}", lang: "Język", trans: "Przetłumacz na dwa pozostałe", transing: "Tłumaczę…", transOk: "Przetłumaczone, przeczytaj przed wysłaniem", transNo: "Nie udało się przetłumaczyć",
    title: "Tytuł, jest też tematem e-maila", text: "Tekst", textHint: "Pusta linia zaczyna nowy akapit.", button: "Napis na przycisku", href: "Dokąd prowadzi", hrefHint: "Strona House of Venus, na przykład /shop, albo adres https://", bad: "Adres musi zaczynać się od / albo https://", pic: "Zdjęcie na górze", up: "Wybierz zdjęcie", uping: "Wgrywam…", pieces: "Rzeczy w Liście", piecesHint: "Do sześciu. Jeśli któraś się sprzeda, zanim List wyjdzie, znika z niego sama.",
    see: "Podgląd", save: "Zapisz szkic", saved: "Zapisane", unsaved: "Niezapisane zmiany", test: "Wyślij próbny do mnie", testOk: "Próbny List wysłany na {e}", send: "Wyślij teraz", sure: "Wyślij do {n}", sureNote: "Tego nie da się cofnąć. Pierwsze Listy wyjdą w ciągu dziesięciu minut, potem po dwadzieścia naraz.", slow: "Przy limicie {d} na dobę zajmie to {x} dni.", no: "Jeszcze nie", plan: "Zaplanuj", del: "Usuń", sureDel: "Na pewno usunąć?", gone: "Usunięte", stop: "Zatrzymaj", stopped: "Zatrzymane. Kto już dostał, ten dostał, reszta nie dostanie.", started: "List wychodzi do {n}", copy: "Zrób z niego nowy szkic", sentOf: "wysłano {a} z {b}", missing: "Brakuje tekstu: {x}. Te osoby dostaną wersję polską.", needPl: "Napisz tytuł i tekst po polsku: bez nich List nie wyjdzie.",
    err: { state: "Ten List nie jest już szkicem", text: "Brakuje tytułu albo tekstu po polsku", empty: "W tej grupie nikt nie poprosił o Listy", forbidden: "Wysłać może administratorka albo osoba od sklepu" } as Record<string, string>,
    limit: "Ile Listów na dobę", limitHint: "Liczą się wszystkie Listy razem. Bezpłatny plan Resend daje 100 e-maili dziennie na całą stronę, a zamówienia też ich potrzebują.", ro: "Listy pisze każda z zespołu, wysyła administratorka albo osoba od sklepu.", links: "Skróty", goes: ["Sklep", "Kalkulator Wenus", "Dziennik", "Ulubione", "Czytania"], none: "Na razie nikogo: {x}.",
  },
  en: {
    groups: "Groups", signs: "By Venus sign", letters: "Letters", noLetters: "There is no Letter yet. Open a group and write the first one.", write: "Write to this group", who: "People", nobody: "There is nobody here now.", all: "Show everybody", csv: "Download CSV", gets: "gets the Letters", notGets: "has not asked for the Letters", got: "{l} of {n} will get the Letter", gotNote: "The others have not asked for the Letters, so nothing goes to them.", noName: "No name",
    st: { draft: "Draft", sending: "Leaving", sent: "Sent", stopped: "Stopped" }, back: "All groups and Letters", to: "To whom", nTo: "People who will get it: {n}", lang: "Language", trans: "Translate into the other two", transing: "Translating…", transOk: "Translated, read it before it leaves", transNo: "The translation did not work",
    title: "Title, also the subject of the e-mail", text: "Text", textHint: "An empty line begins a new paragraph.", button: "Words on the button", href: "Where it leads", hrefHint: "A page of House of Venus, for example /shop, or an https:// address", bad: "The address must begin with / or https://", pic: "Picture at the top", up: "Choose a picture", uping: "Uploading…", pieces: "Pieces in the Letter", piecesHint: "Up to six. If one is sold before the Letter leaves, it drops out by itself.",
    see: "Preview", save: "Save the draft", saved: "Saved", unsaved: "Changes not saved", test: "Send me a test", testOk: "Test Letter sent to {e}", send: "Send now", sure: "Send to {n}", sureNote: "This cannot be undone. The first Letters leave within ten minutes, then twenty at a time.", slow: "With the limit of {d} a day it takes {x} days.", no: "Not yet", plan: "Plan it", del: "Delete", sureDel: "Really delete it?", gone: "Deleted", stop: "Stop it", stopped: "Stopped. Those who got it have it, the others will not.", started: "The Letter is leaving for {n}", copy: "Make a new draft of it", sentOf: "{a} of {b} sent", missing: "The text is missing in: {x}. Those readers get the Polish one.", needPl: "Write the title and the text in Polish: without them the Letter does not leave.",
    err: { state: "This Letter is no longer a draft", text: "The title or the text in Polish is missing", empty: "Nobody in this group has asked for the Letters", forbidden: "Only an administrator or the shop manager may send" } as Record<string, string>,
    limit: "Letters per day", limitHint: "It counts all the Letters together. The free plan of Resend gives 100 e-mails a day for the whole site, and the orders need some too.", ro: "Everybody in the team may write a Letter; an administrator or the shop manager sends it.", links: "Shortcuts", goes: ["Shop", "Venus calculator", "Journal", "Favourites", "Readings"], none: "Nobody yet: {x}.",
  },
  it: {
    groups: "Gruppi", signs: "Per segno di Venere", letters: "Lettere", noLetters: "Non c'è ancora nessuna Lettera. Apri un gruppo e scrivi la prima.", write: "Scrivi a questo gruppo", who: "Persone", nobody: "Adesso qui non c'è nessuno.", all: "Mostra tutte", csv: "Scarica CSV", gets: "riceve le Lettere", notGets: "non ha chiesto le Lettere", got: "{l} su {n} riceveranno la Lettera", gotNote: "Le altre non hanno chiesto le Lettere, quindi a loro non parte niente.", noName: "Senza nome",
    st: { draft: "Bozza", sending: "In partenza", sent: "Spedita", stopped: "Fermata" }, back: "Tutti i gruppi e le Lettere", to: "A chi", nTo: "Persone che la ricevono: {n}", lang: "Lingua", trans: "Traduci nelle altre due", transing: "Traduco…", transOk: "Tradotta: rileggila prima di spedire", transNo: "La traduzione non è riuscita",
    title: "Titolo, è anche l'oggetto dell'email", text: "Testo", textHint: "Una riga vuota comincia un nuovo paragrafo.", button: "Scritta sul pulsante", href: "Dove porta", hrefHint: "Una pagina di House of Venus, per esempio /shop, oppure un indirizzo https://", bad: "L'indirizzo deve cominciare con / oppure https://", pic: "Foto in alto", up: "Scegli una foto", uping: "Carico…", pieces: "Capi nella Lettera", piecesHint: "Fino a sei. Se uno viene venduto prima che la Lettera parta, sparisce da solo.",
    see: "Anteprima", save: "Salva la bozza", saved: "Salvata", unsaved: "Modifiche non salvate", test: "Mandami una prova", testOk: "Lettera di prova spedita a {e}", send: "Spedisci adesso", sure: "Spedisci a {n}", sureNote: "Non si può richiamare. Le prime partono entro dieci minuti, poi venti alla volta.", slow: "Con il limite di {d} al giorno ci vogliono {x} giorni.", no: "Non ancora", plan: "Programma", del: "Elimina", sureDel: "La elimino davvero?", gone: "Eliminata", stop: "Ferma", stopped: "Fermata. Chi l'ha già ricevuta ce l'ha, alle altre non arriva.", started: "La Lettera parte per {n}", copy: "Fanne una nuova bozza", sentOf: "spedite {a} su {b}", missing: "Manca il testo in: {x}. Quelle persone ricevono la versione polacca.", needPl: "Scrivi titolo e testo in polacco: senza, la Lettera non parte.",
    err: { state: "Questa Lettera non è più una bozza", text: "Manca il titolo o il testo in polacco", empty: "In questo gruppo nessuna ha chiesto le Lettere", forbidden: "Può spedire solo l'amministratrice o chi segue il negozio" } as Record<string, string>,
    limit: "Lettere al giorno", limitHint: "Conta tutte le Lettere insieme. Il piano gratuito di Resend dà 100 email al giorno per tutto il sito, e servono anche agli ordini.", ro: "Le Lettere le può scrivere tutta la squadra; le spedisce l'amministratrice o chi segue il negozio.", links: "Scorciatoie", goes: ["Negozio", "Calcolatore di Venere", "Diario", "Preferiti", "Letture"], none: "Ancora nessuna: {x}.",
  },
};
/** How many people; in Polish after «do» (send to …). */
const PEOPLE: Record<Lg, (n: number) => string> = {
  pl: (n) => `${n} ${n === 1 ? "osoby" : "osób"}`,
  en: (n) => `${n} ${n === 1 ? "person" : "people"}`, it: (n) => `${n} ${n === 1 ? "persona" : "persone"}`,
};
const LINKS = ["/shop", "/calculator", "/journal", "/account/wishlist", "/account/readings"], okHref = (s: string) => /^(\/[^/]|https:\/\/)/.test(s);
type Draft = Pick<Letter, "grp" | "title" | "body" | "button" | "href" | "image" | "pieces">;
const only = (l: Draft): Draft => ({ grp: l.grp, title: l.title, body: l.body, button: l.button, href: l.href?.trim() || null, image: l.image || null, pieces: l.pieces });

/** Admin › Groups and Letters (idea B41, switch «clientGroups»). The database counts the groups and sends a few Letters at a time; hov-mail writes the e-mail. */
export function LettersManager({ counts, letters, sent, pieces, words, signs, canSend, boss, design, day, openId }: {
  counts: Counts; letters: Letter[]; sent: Record<string, number>; pieces: PickPiece[]; words: SignWords; signs: string[]; canSend: boolean; boss: boolean; design: Design; day: number; openId?: string;
}) {
  const loc = useLocale() as Lg, t = T[loc] ?? T.en, fmt = useFormatter(), toast = useToast(), ppl = PEOPLE[loc] ?? PEOPLE.en;
  const [list, setList] = useState(letters), first = list.find((x) => x.id === openId);
  const [cur, setCur] = useState<{ k: number; id: string | null; d: Draft } | null>(first ? { k: 0, id: first.id, d: only(first) } : null), [limit, setLimit] = useState(day), [kept, setKept] = useState(day);
  const name = (g: string) => (g.startsWith("sign:") ? SIGN_GROUP.name[loc].replace("{s}", words[loc][g.slice(5)]?.in ?? "") : GROUP_TEXT[g as "new"]?.name[loc] ?? g);
  const when = (s: string) => fmt.dateTime(new Date(s), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
  const open = (l: Letter | null, d?: Draft) => { setCur(l ? { k: Date.now(), id: l.id, d: only(l) } : d ? { k: Date.now(), id: null, d } : null); window.scrollTo({ top: 0 }); };
  const put = (l: Letter) => setList((x) => (x.some((y) => y.id === l.id) ? x.map((y) => (y.id === l.id ? l : y)) : [l, ...x]));

  const some = signs.filter((s) => counts[`sign:${s}`]?.[0]).sort((a, b) => counts[`sign:${b}`]![0] - counts[`sign:${a}`]![0]);
  if (cur) return (
    <Editor key={cur.k} start={cur} row={list.find((x) => x.id === cur.id) ?? null} {...{ t, loc, counts, pieces, canSend, design, name, ppl, toast }} sent={sent[cur.id ?? ""] ?? 0} limit={kept} groups={[...GROUPS, ...signs.map((s) => `sign:${s}`)]}
      onSaved={(l, isNew) => { put(l); if (isNew) setCur((c) => c && { ...c, id: l.id }); }} onGone={(id) => { setList((x) => x.filter((y) => y.id !== id)); open(null); }} onBack={() => open(null)} onCopy={(d) => open(null, d)} />
  );
  return (
    <div className="space-y-8">
      {!canSend && <p className="text-[15px] text-black/65 dark:text-white/65">{t.ro}</p>}
      <section aria-labelledby="l-letters">
        <h2 id="l-letters" className="mb-3 font-display text-2xl">{t.letters}</h2>
        {!list.length ? <Card><p className="text-[15px]">{t.noLetters}</p></Card> : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {list.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => open(l)} className="flex h-full w-full flex-col items-start rounded-xl border border-black/[0.06] bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[#B08D57] dark:border-white/10 dark:bg-white/[0.03]">
                  <span className="text-[13px] text-black/60 dark:text-white/60"><b className={cn("font-medium", l.status === "sending" ? "text-[#8A6A33] dark:text-[#C6A15B]" : "text-black dark:text-white")}>{t.st[l.status]}</b>{l.status === "draft" ? "" : `, ${t.sentOf.replace("{a}", String(sent[l.id] ?? 0)).replace("{b}", String(l.total))}`}</span>
                  <span className="mt-1 font-display text-xl leading-snug">{l.title[loc]?.trim() || l.title.pl?.trim() || "…"}</span>
                  <span className="mt-1 text-[13px] text-black/60 dark:text-white/60">{name(l.grp)}, {when(l.started_at ?? l.updated_at)}</span>
                  {l.status === "sending" && <span aria-hidden className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/12"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${Math.round(((sent[l.id] ?? 0) / Math.max(1, l.total)) * 100)}%` }} /></span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="l-groups">
        <h2 id="l-groups" className="mb-3 font-display text-2xl">{t.groups}</h2>
        <ul className="grid items-start gap-3 lg:grid-cols-2">{GROUPS.map((g) => <Group key={g} id={g} name={name(g)} what={GROUP_TEXT[g].what[loc]} n={counts[g] ?? [0, 0]} {...{ t, canSend }} onWrite={() => open(null, startLetter(g, words))} />)}</ul>
        <h3 className="mt-6 mb-3 font-display text-xl">{t.signs}</h3>
        <ul className="grid items-start gap-3 lg:grid-cols-2">{some.map((s) => <Group key={s} small id={`sign:${s}`} name={name(`sign:${s}`)} what={SIGN_GROUP.what[loc]} n={counts[`sign:${s}`] ?? [0, 0]} {...{ t, canSend }} onWrite={() => open(null, startLetter(`sign:${s}`, words))} />)}</ul>
        {some.length < signs.length && <p className={cn("text-[14px] leading-relaxed text-black/65 dark:text-white/65", !!some.length && "mt-4")}>{t.none.replace("{x}", signs.filter((s) => !some.includes(s)).map((s) => name(`sign:${s}`)).join(", "))}</p>}
      </section>
      {boss && (
        <Card>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <label className="block"><span className="mb-1.5 block text-[15px]">{t.limit}</span><NumInput type="number" min={1} max={50000} value={limit} onChange={(e) => setLimit(Math.max(1, Math.min(50000, Math.round(Number(e.target.value) || 1))))} className={cn(inputClass, "!w-28")} /></label>
            {limit !== kept && <button type="button" className={btnPrimary} onClick={async () => { const r = await setSetting("house_letters", { day: limit }); if (r.ok) setKept(limit); toast(r.ok ? t.saved : r.error, r.ok ? undefined : "error"); }}>{t.save.split(" ")[0]}</button>}
          </div>
          <p className="mt-2 max-w-prose text-[13px] leading-relaxed text-black/60 dark:text-white/60">{t.limitHint}</p>
        </Card>
      )}
    </div>
  );
}

type Words = (typeof T)["en"];
function Group({ id, name, what, n, small, t, canSend, onWrite }: { id: string; name: string; what: string; n: [number, number]; small?: boolean; t: Words; canSend: boolean; onWrite: () => void }) {
  const [on, setOn] = useState(false), [people, setPeople] = useState<GroupPerson[] | null>(null), [all, setAll] = useState(false);
  const show = async () => {
    setOn(!on);
    if (on || people || !canSend || !n[0]) return;
    const { data } = await supabaseBrowser().rpc("group_list" as never, { p_group: id } as never);
    setPeople((data as unknown as GroupPerson[] | null) ?? []);
  };
  return (
    <li>
      <Card className="!p-0">
        <button type="button" aria-expanded={on} onClick={() => void show()} className={cn("flex w-full items-center justify-between gap-4 text-left", small ? "px-5 py-3.5" : "p-5")}>
          <span className="min-w-0"><span className={cn("block font-display leading-tight", small ? "text-lg" : "text-xl")}>{name}</span>{!small && <span className="mt-1 block text-[13px] leading-snug text-black/60 dark:text-white/60">{what}</span>}</span>
          <span className="shrink-0 font-display text-2xl tabular-nums">{n[0]}</span>
        </button>
        {on && (
          <div className="space-y-4 px-5 pb-5">
            {small && <p className="text-[13px] leading-snug text-black/60 dark:text-white/60">{what}</p>}
            {!n[0] ? <p className="text-[15px]">{t.nobody}</p> : <p className="text-[15px] leading-relaxed">{t.got.replace("{l}", String(n[1])).replace("{n}", String(n[0]))}. {n[1] < n[0] && <span className="text-black/60 dark:text-white/60">{t.gotNote}</span>}</p>}
            {canSend && !!n[0] && (!people ? <p role="status" className="text-sm">…</p> : (
              <ul aria-label={t.who} className="divide-y divide-black/6 border-y border-black/6 dark:divide-white/10 dark:border-white/10">
                {(all ? people : people.slice(0, 6)).map((p) => <li key={p.email} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-[14px]"><span className="min-w-0 break-words">{p.name || t.noName}<span className="block text-[13px] break-all text-black/60 dark:text-white/60">{p.email}</span></span><span className="text-[13px] text-black/60 dark:text-white/60">{p.letter ? `✓ ${t.gets}` : t.notGets}</span></li>)}
              </ul>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} onClick={onWrite}>{t.write}</button>
              {people && people.length > 6 && !all && <button type="button" className={btnGhost} onClick={() => setAll(true)}>{t.all}: {people.length}</button>}
              {!!people?.length && <CsvButton rows={people.map((p) => ({ name: p.name ?? "", email: p.email, locale: p.locale ?? "", letters: p.letter ? "yes" : "no" }))} filename={`houseofvenus-${id.replace(":", "-")}.csv`} label={t.csv} />}
            </div>
          </div>
        )}
      </Card>
    </li>
  );
}

function Editor({ start, row, sent, t, loc, counts, pieces, canSend, design, limit, groups, name, ppl, toast, onSaved, onGone, onBack, onCopy }: {
  start: { id: string | null; d: Draft }; row: Letter | null; sent: number; t: Words; loc: Lg; counts: Counts; pieces: PickPiece[]; canSend: boolean; design: Design; limit: number; groups: string[]; name: (g: string) => string; ppl: (n: number) => string; toast: ReturnType<typeof useToast>;
  onSaved: (l: Letter, isNew: boolean) => void; onGone: (id: string) => void; onBack: () => void; onCopy: (d: Draft) => void;
}) {
  const [d, setD] = useState(start.d), [was, setWas] = useState(start.id ? JSON.stringify(start.d) : ""), [lg, setLg] = useState<Lg>(loc), [busy, setBusy] = useState(""), [ask, setAsk] = useState(""), [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const draft = !row || row.status === "draft", dirty = JSON.stringify(only(d)) !== was, set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p })), n = (counts[d.grp] ?? [0, 0])[1];
  const say = (k: "title" | "body" | "button", v: string) => set({ [k]: { ...d[k], [lg]: v } }), full = (g: Lg) => !!d.title[g]?.trim() && !!d.body[g]?.trim();
  const less = LGS.filter((g) => g !== "pl" && !full(g)), bad = !!d.href?.trim() && !okHref(d.href.trim());
  const html = useMemo(() => {
    if (!origin) return "";
    const chosen = d.pieces.map((id) => pieces.find((p) => p.id === id)).filter((p) => !!p);
    return renderEmail("house_letter", lg, design, {
      ...letterVars({ ...d, href: d.href?.trim() || null } as Letter, lg, origin),
      ...(chosen.length ? { newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href: "", pieces: chosen.map((p) => ({ title: p.title, meta: `${Math.round(p.sale ?? p.price)} zł`, image: p.image.startsWith("http") ? p.image : origin + p.image, href: "#" })) } } : {}),
    }).html;
  }, [d, lg, design, origin, pieces]);
  const errOf = (m: string) => t.err[Object.keys(t.err).find((k) => m.includes(k)) ?? ""] ?? m;

  const save = async (): Promise<string | null> => {
    if (bad) { toast(t.bad, "error"); return null; }
    const v = only(d), q = supabaseBrowser().from("house_letters" as never);
    const { data, error } = row ? await q.update({ ...v, updated_at: new Date().toISOString() } as never).eq("id", row.id).select("*").single() : await q.insert(v as never).select("*").single();
    if (error || !data) { toast(error?.message ?? "—", "error"); return null; }
    setWas(JSON.stringify(v)); onSaved(data as unknown as Letter, !row);
    return (data as unknown as Letter).id;
  };
  const run = async (k: string, f: () => Promise<void>) => { setBusy(k); try { await f(); } finally { setBusy(""); setAsk(""); } };
  const id = async () => (row && !dirty ? row.id : save());
  const test = () => run("test", async () => {
    const x = await id(); if (!x) return;
    const { data, error } = await supabaseBrowser().functions.invoke("hov-mail", { body: { test: true, letter: x, locale: lg } });
    toast(error || !data?.ok ? error?.message ?? String(data?.error ?? "") : t.testOk.replace("{e}", data.to), error || !data?.ok ? "error" : undefined);
  });
  const send = () => run("send", async () => {
    const x = await id(); if (!x) return;
    const { data, error } = await supabaseBrowser().rpc("letter_start" as never, { p_id: x } as never);
    if (error) return toast(errOf(error.message), "error");
    onSaved({ ...(row ?? ({ id: x, created_at: "", ...d } as Letter)), ...only(d), status: "sending", total: Number(data), started_at: new Date().toISOString(), updated_at: new Date().toISOString(), done_at: null }, false);
    toast(t.started.replace("{n}", ppl(Number(data))));
  });
  const stop = () => run("stop", async () => {
    const { error } = await supabaseBrowser().rpc("letter_stop" as never, { p_id: row!.id } as never);
    if (error) return toast(errOf(error.message), "error");
    onSaved({ ...row!, status: "stopped", done_at: new Date().toISOString() }, false); toast(t.stopped);
  });
  const del = () => run("del", async () => { const { error } = await supabaseBrowser().from("house_letters" as never).delete().eq("id", row!.id); if (error) toast(error.message, "error"); else { toast(t.gone); onGone(row!.id); } });
  const translate = () => run("tr", async () => {
    const next = { title: { ...d.title }, body: { ...d.body }, button: { ...d.button } }; let good = 0;
    for (const to of LGS.filter((g) => g !== lg)) {
      const r = await askAi("translate", [{ role: "user", content: `Translate the values of this JSON from ${NAMES[lg]} into ${NAMES[to]} for a letter of a second-hand fashion shop to a woman who buys there: natural, warm, plain, keep the empty lines between paragraphs. Answer ONLY with the JSON, same keys.\n${JSON.stringify({ title: d.title[lg], body: d.body[lg], button: d.button[lg] ?? "" })}` }], to);
      const j = r.ok ? jsonOf<{ title: string; body: string; button: string }>(r.reply) : null;
      if (j?.title && j.body) { next.title[to] = j.title; next.body[to] = j.body; next.button[to] = j.button ?? ""; good++; }
    }
    set(next); toast(good === 2 ? t.transOk : t.transNo, good === 2 ? undefined : "error");
  });

  const chips = <div role="group" aria-label={t.lang} className="flex gap-2">{LGS.map((g) => <button key={g} type="button" aria-pressed={lg === g} onClick={() => setLg(g)} className={cn("min-h-10 rounded-full px-4 text-sm uppercase", lg === g ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{g}</button>)}</div>;
  const days = Math.ceil(n / limit), hint = "mt-1.5 text-[13px] leading-snug text-black/60 dark:text-white/60";
  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-[15px] underline decoration-[#B08D57] underline-offset-4"><span aria-hidden>←</span> {t.back}</button>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="min-w-0 space-y-4">
          {draft ? <>
            <Card>
              <Field label={t.to}><select value={d.grp} onChange={(e) => set({ grp: e.target.value })} className={inputClass}>{groups.map((g) => <option key={g} value={g}>{name(g)} ({(counts[g] ?? [0, 0])[1]})</option>)}</select></Field>
              <p className={hint}>{n ? t.nTo.replace("{n}", String(n)) : t.err.empty}</p>
            </Card>
            <Card>
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">{chips}<button type="button" disabled={!!busy || !full(lg)} onClick={() => void translate()} className={btnGhost}>{busy === "tr" ? t.transing : t.trans}</button></div>
                <Field label={t.title}><input lang={lg} value={d.title[lg] ?? ""} maxLength={120} onChange={(e) => say("title", e.target.value)} className={cn(inputClass, "!h-12 !text-lg")} /></Field>
                <Field label={t.text} help={t.textHint}><textarea lang={lg} rows={10} maxLength={4000} value={d.body[lg] ?? ""} onChange={(e) => say("body", e.target.value)} className={cn(textareaClass, "!text-[15px]")} /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t.button}><input lang={lg} value={d.button[lg] ?? ""} maxLength={40} onChange={(e) => say("button", e.target.value)} className={inputClass} /></Field>
                  <Field label={t.href} help={bad ? t.bad : t.hrefHint}><input value={d.href ?? ""} aria-invalid={bad} maxLength={300} onChange={(e) => set({ href: e.target.value })} className={cn(inputClass, bad && "!border-[#9A3B2E]")} /></Field>
                </div>
                <div role="group" aria-label={t.links} className="flex flex-wrap gap-2">{LINKS.map((x, i) => <button key={x} type="button" aria-pressed={d.href === x} onClick={() => set({ href: x })} className={cn("min-h-9 rounded-full border px-3.5 text-[13px]", d.href === x ? "border-[#B08D57] bg-[#B08D57]/12" : "border-black/12 hover:border-[#B08D57] dark:border-white/15")}>{t.goes[i]}</button>)}</div>
              </div>
            </Card>
            <Card><h3 className="mb-3 font-display text-xl">{t.pic}</h3><ImageUploader max={1} value={d.image ? [d.image] : []} onChange={(v) => set({ image: v[0] ?? null })} folder="letters" labels={{ upload: t.up, uploading: t.uping, help: "" }} /></Card>
            <Card><h3 className="font-display text-xl">{t.pieces}</h3><p className={cn(hint, "mb-3")}>{t.piecesHint}</p><PiecePick pieces={pieces} value={d.pieces} onChange={(v) => set({ pieces: v })} max={6} /></Card>
          </> : (
            <Card>
              <p className="text-[13px] text-black/60 dark:text-white/60">{name(d.grp)}</p>
              <h3 className="mt-1 font-display text-2xl leading-snug">{d.title[loc] || d.title.pl}</h3>
              <p className="mt-2 text-[15px]"><b className="font-medium">{t.st[row.status]}</b>, {t.sentOf.replace("{a}", String(sent)).replace("{b}", String(row.total))}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {row.status === "sending" && canSend && <button type="button" disabled={!!busy} onClick={() => void stop()} className={btnPrimary}>{t.stop}</button>}
                <button type="button" className={btnGhost} onClick={() => onCopy(only(d))}>{t.copy}</button>
                {row.status !== "sending" && <button type="button" disabled={!!busy} className={btnDanger} onClick={() => (ask === "del" ? void del() : setAsk("del"))}>{ask === "del" ? t.sureDel : t.del}</button>}
              </div>
            </Card>
          )}
        </div>
        <div className="min-w-0 space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)]">
          {draft && (
            <Card>
              {!full("pl") ? <p className="mb-4 text-[15px] leading-snug text-[#9A3B2E] dark:text-[#E9A79A]">{t.needPl}</p> : !!less.length && <p className="mb-4 text-[15px] leading-snug text-black/70 dark:text-white/70">{t.missing.replace("{x}", less.map((g) => g.toUpperCase()).join(", "))}</p>}
              {ask === "send" ? (
                <div role="group" aria-label={t.send}>
                  <p className="text-[15px] leading-relaxed">{t.sureNote}{days > 1 && ` ${t.slow.replace("{d}", String(limit)).replace("{x}", String(days))}`}</p>
                  <div className="mt-4 flex flex-wrap gap-2"><button type="button" autoFocus disabled={!!busy} onClick={() => void send()} className={btnPrimary}>{t.sure.replace("{n}", ppl(n))}</button><button type="button" className={btnGhost} onClick={() => setAsk("")}>{t.no}</button></div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {(dirty || !row) && <button type="button" disabled={!!busy} onClick={() => void run("save", async () => { if (await save()) toast(t.saved); })} className={btnPrimary}>{t.save}</button>}
                  <button type="button" disabled={!!busy || !full(lg)} onClick={() => void test()} className={btnGhost}>{busy === "test" ? "…" : t.test}</button>
                  {canSend && <button type="button" disabled={!!busy || !full("pl") || !n || bad} onClick={() => setAsk("send")} className={!dirty && row ? btnPrimary : btnGhost}>{t.send}</button>}
                  {canSend && row && !dirty && full("pl") && <Link href={`/admin/plan?letter=${row.id}`} className={btnGhost}>{t.plan}</Link>}
                  {row && <button type="button" disabled={!!busy} className={btnDanger} onClick={() => (ask === "del" ? void del() : setAsk("del"))}>{ask === "del" ? t.sureDel : t.del}</button>}
                  {dirty && row && <span className="w-full text-[13px] text-[#8A6A33] dark:text-[#C6A15B]">{t.unsaved}</span>}
                </div>
              )}
            </Card>
          )}
          <Card className="!p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4"><h3 className="font-display text-xl">{t.see}</h3>{!draft && chips}{draft && <span className="text-sm uppercase">{lg}</span>}</div>
            {html && <iframe title={t.see} sandbox="" srcDoc={html} className="block h-[640px] w-full border-t border-black/8 bg-white dark:border-white/12" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
