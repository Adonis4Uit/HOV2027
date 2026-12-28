"use client";
import { useFormatter, useLocale } from "next-intl";
import { useCallback, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { nextDay, type PickPiece, type PlanData, type Planned, SHOP_WHATS, toInput, type What, WHATS } from "@/lib/plan";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PiecePick } from "./PiecePick";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Lg = "pl" | "en" | "it";
const T = {
  pl: {
    add: "Zaplanuj coś nowego", what: "Co ma się wydarzyć", w: { sale: "Promocja", piece_on: "Rzeczy na witrynę", piece_off: "Rzeczy do szkiców", banner: "Pasek na górze", feature: "Funkcja strony", campaign: "Kampania", letter: "List" } as Record<What, string>,
    lead: { sale: "Ceny spadają o wybranej godzinie i wracają same. Rzeczy z Aksamitnego pokoju i te, które już są w promocji, zostają bez zmian.", piece_on: "Szkice pojawiają się w sklepie o wybranej godzinie.", piece_off: "Dostępne rzeczy znikają ze sklepu i wracają do szkiców.", banner: "Jedno zdanie nad menu, w trzech językach. Po czasie wraca to, co było wcześniej.", feature: "Włącz albo wyłącz część strony, na przykład nocną atmosferę, tylko na jakiś czas.", campaign: "Strona kampanii otwiera się i zamyka sama.", letter: "Gotowy List wychodzi do swojej grupy o wybranej godzinie." } as Record<What, string>,
    percent: "Zniżka w procentach", to: "Których rzeczy dotyczy", all: "Wszystkich", cat: "Jednej kategorii", chosen: "Wybranych", offer: "Nazwa oferty (nieobowiązkowo)", offerHint: "Widać ją przy cenie, na przykład „Noc Wenus”.", which: "Które rzeczy", noDraft: "Nie ma teraz szkiców.", strip: "Zdanie na pasku", feat: "Która funkcja", feats: "Szukaj funkcji…", on: "Włącz", off: "Wyłącz", now: "teraz {s}", sOn: "włączona", sOff: "wyłączona", camp: "Która kampania", noCamp: "Nie ma jeszcze kampanii. Robi się je w Admin › Strony › Kampanie.", let: "Który List", noLet: "Nie ma szkicu Listu.", goLet: "Napisz List",
    start: "Kiedy się zaczyna", end: "Kiedy się kończy", endNo: "Bez końca", endHint: "Zostaw puste, jeśli ma zostać na stałe.", d1: "jutro o 9:00", d2: "sobota, 10:00", h24: "po dobie", d3: "po 3 dniach", d7: "po tygodniu", save: "Zaplanuj", saving: "Zapisuję…", saved: "Zaplanowane",
    e: { at: "Wybierz datę i godzinę.", back: "Koniec musi być po początku.", ids: "Zaznacz co najmniej jedną rzecz.", pct: "Zniżka od 1 do 90 procent.", cat: "Wybierz kategorię.", strip: "Napisz zdanie po polsku.", feat: "Wybierz funkcję.", camp: "Wybierz kampanię.", let: "Wybierz List." },
    gOn: "Teraz trwa", gWait: "Czeka na swoją godzinę", gDone: "Ostatnie", none: "Nic nie jest zaplanowane.", from: "Od {d}", until: "do {d}", at: "{d}", stop: "Zakończ teraz", del: "Usuń", sure: "Na pewno?", done: "Zrobione {d}", stopped: "Zakończone wcześniej", failed: "Nie udało się: {e}", gone: "Usunięte", ended: "Zakończone", pieces: "Rzeczy: {n}", allP: "Cały sklep", catP: "Kategoria: {c}", tick: "Zmiany dzieją się same, także gdy panel jest zamknięty. Na stronie widać je w ciągu minuty lub dwóch.", ro: "Możesz zobaczyć plan. Dodają do niego administratorka i osoba od sklepu.",
    err: { empty: "w tej grupie nikt nie zgodził się na Listy", text: "w Liście brakuje tytułu albo tekstu po polsku", state: "List nie jest już szkicem", campaign: "kampanii już nie ma", key: "takiej funkcji nie ma" } as Record<string, string>,
  },
  en: {
    add: "Plan something new", what: "What should happen", w: { sale: "Sale", piece_on: "Pieces to the shop", piece_off: "Pieces to drafts", banner: "Strip at the top", feature: "Feature of the site", campaign: "Campaign", letter: "Letter" } as Record<What, string>,
    lead: { sale: "Prices go down at the hour you choose and come back by themselves. The pieces of the Velvet Room and the ones already on sale stay as they are.", piece_on: "Drafts appear in the shop at the hour you choose.", piece_off: "Available pieces leave the shop and go back to drafts.", banner: "One sentence above the menu, in three languages. Afterwards what was there before comes back.", feature: "Switch a part of the site on or off, the night mood for example, only for some time.", campaign: "The page of a campaign opens and closes by itself.", letter: "A finished Letter leaves for its group at the hour you choose." } as Record<What, string>,
    percent: "Discount in per cent", to: "Which pieces", all: "All of them", cat: "One category", chosen: "Chosen ones", offer: "Name of the offer (optional)", offerHint: "It shows next to the price, “The night of Venus” for example.", which: "Which pieces", noDraft: "There are no drafts now.", strip: "The sentence of the strip", feat: "Which feature", feats: "Search a feature…", on: "Switch on", off: "Switch off", now: "now {s}", sOn: "on", sOff: "off", camp: "Which campaign", noCamp: "No campaigns yet. They are made in Admin › Pages › Campaigns.", let: "Which Letter", noLet: "There is no draft of a Letter.", goLet: "Write a Letter",
    start: "When it starts", end: "When it ends", endNo: "No end", endHint: "Leave it empty if it should stay.", d1: "tomorrow at 9:00", d2: "Saturday, 10:00", h24: "after a day", d3: "after 3 days", d7: "after a week", save: "Plan it", saving: "Saving…", saved: "Planned",
    e: { at: "Choose the day and the hour.", back: "The end must come after the start.", ids: "Tick at least one piece.", pct: "A discount from 1 to 90 per cent.", cat: "Choose a category.", strip: "Write the sentence in Polish.", feat: "Choose a feature.", camp: "Choose a campaign.", let: "Choose a Letter." },
    gOn: "Happening now", gWait: "Waiting for their hour", gDone: "The latest ones", none: "Nothing is planned.", from: "From {d}", until: "to {d}", at: "{d}", stop: "End it now", del: "Remove", sure: "Are you sure?", done: "Done {d}", stopped: "Ended earlier", failed: "It did not work: {e}", gone: "Removed", ended: "Ended", pieces: "Pieces: {n}", allP: "The whole shop", catP: "Category: {c}", tick: "Things happen by themselves, also with the dashboard closed. They show on the site within a minute or two.", ro: "You can read the plan. The administrator and the shop manager add to it.",
    err: { empty: "nobody in this group agreed to receive Letters", text: "the Letter has no title or text in Polish", state: "the Letter is no longer a draft", campaign: "the campaign is gone", key: "there is no such feature" } as Record<string, string>,
  },
  it: {
    add: "Programma qualcosa di nuovo", what: "Che cosa deve succedere", w: { sale: "Saldo", piece_on: "Capi in vetrina", piece_off: "Capi in bozza", banner: "Striscia in alto", feature: "Funzione del sito", campaign: "Campagna", letter: "Lettera" } as Record<What, string>,
    lead: { sale: "I prezzi scendono all'ora che scegli e tornano da soli. I capi della Stanza di velluto e quelli già in saldo restano come sono.", piece_on: "Le bozze compaiono nel negozio all'ora che scegli.", piece_off: "I capi disponibili escono dal negozio e tornano in bozza.", banner: "Una frase sopra il menu, in tre lingue. Alla fine torna quello che c'era prima.", feature: "Accendi o spegni una parte del sito, per esempio l'atmosfera notturna, solo per un po'.", campaign: "La pagina di una campagna si apre e si chiude da sola.", letter: "Una Lettera già scritta parte per il suo gruppo all'ora che scegli." } as Record<What, string>,
    percent: "Sconto in percentuale", to: "Su quali capi", all: "Tutti", cat: "Una categoria", chosen: "Scelti da te", offer: "Nome dell'offerta (facoltativo)", offerHint: "Si legge vicino al prezzo, per esempio «La notte di Venere».", which: "Quali capi", noDraft: "Adesso non ci sono bozze.", strip: "La frase della striscia", feat: "Quale funzione", feats: "Cerca una funzione…", on: "Accendi", off: "Spegni", now: "adesso {s}", sOn: "accesa", sOff: "spenta", camp: "Quale campagna", noCamp: "Non ci sono ancora campagne. Si creano in Admin › Pagine › Campagne.", let: "Quale Lettera", noLet: "Non c'è una bozza di Lettera.", goLet: "Scrivi una Lettera",
    start: "Quando comincia", end: "Quando finisce", endNo: "Senza fine", endHint: "Lascia vuoto se deve restare.", d1: "domani alle 9:00", d2: "sabato alle 10:00", h24: "dopo un giorno", d3: "dopo 3 giorni", d7: "dopo una settimana", save: "Programma", saving: "Salvo…", saved: "Programmato",
    e: { at: "Scegli giorno e ora.", back: "La fine deve venire dopo l'inizio.", ids: "Scegli almeno un capo.", pct: "Uno sconto da 1 a 90 per cento.", cat: "Scegli una categoria.", strip: "Scrivi la frase in polacco.", feat: "Scegli una funzione.", camp: "Scegli una campagna.", let: "Scegli una Lettera." },
    gOn: "In corso adesso", gWait: "Aspettano la loro ora", gDone: "Le ultime", none: "Non c'è niente in programma.", from: "Dal {d}", until: "al {d}", at: "{d}", stop: "Finisci adesso", del: "Togli", sure: "Davvero?", done: "Fatto {d}", stopped: "Finito prima", failed: "Non è riuscito: {e}", gone: "Tolto", ended: "Finito", pieces: "Capi: {n}", allP: "Tutto il negozio", catP: "Categoria: {c}", tick: "Le cose succedono da sole, anche con il pannello chiuso. Sul sito si vedono entro un minuto o due.", ro: "Puoi leggere il programma. Ad aggiungere sono l'amministratrice e chi segue il negozio.",
    err: { empty: "in questo gruppo nessuna ha accettato le Lettere", text: "nella Lettera manca il titolo o il testo in polacco", state: "la Lettera non è più una bozza", campaign: "la campagna non c'è più", key: "questa funzione non esiste" } as Record<string, string>,
  },
};
export type PlanMoment = { id: string; at: string; name: string };
type Props = { initial: Planned[]; pieces: PickPiece[]; categories: { slug: string; label: string }[]; features: { key: string; label: string; on: boolean }[]; campaigns: { slug: string; title: string; on: boolean }[]; letters: { id: string; title: string }[]; moments: PlanMoment[]; boss: boolean; shop: boolean; letter?: string };

const chip = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full border px-4 text-left text-sm leading-tight transition", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 text-black/70 hover:border-[#B08D57] dark:border-white/20 dark:text-white/70");
const quick = "inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-black/[0.05] px-3 text-[13px] leading-tight hover:bg-[#B08D57]/20 dark:bg-white/10";

/** Admin › Plan (idea B42, switch «planAhead»): sales, pieces, the strip, features, campaigns and Letters that start and end by themselves. */
export function PlanBoard({ initial, pieces, categories, features, campaigns, letters, moments, boss, shop, letter }: Props) {
  const loc = useLocale() as Lg, t = T[loc] ?? T.en, fmt = useFormatter(), toast = useToast(), can = boss ? [...WHATS] : shop ? SHOP_WHATS : [];
  const [list, setList] = useState(initial), [what, setWhat] = useState<What>(letter ? "letter" : "sale"), [busy, setBusy] = useState(false), [sure, setSure] = useState("");
  const [at, setAt] = useState(""), [back, setBack] = useState(""), [err, setErr] = useState("");
  const [pct, setPct] = useState("20"), [scope, setScope] = useState<"all" | "cat" | "ids">("all"), [cat, setCat] = useState(""), [offer, setOffer] = useState(""), [ids, setIds] = useState<string[]>([]);
  const [strip, setStrip] = useState({ pl: "", en: "", it: "" }), [feat, setFeat] = useState(""), [fq, setFq] = useState(""), [fOn, setFOn] = useState(true), [slug, setSlug] = useState(""), [let_, setLet] = useState(letter ?? "");
  const day = (iso: string) => fmt.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const load = useCallback(async () => { const { data } = await supabaseBrowser().from("planned_changes" as never).select("*").order("at", { ascending: true }).limit(200); if (data) setList(data as unknown as Planned[]); }, []);
  const pick = (w: What) => { setWhat(w); setErr(""); setIds([]); };
  const found = finder(fq), shownFeatures = features.filter((x) => x.key === feat || (found ? found(`${x.label} ${x.key}`) : false)).slice(0, 8), fNow = features.find((x) => x.key === feat);

  const save = async () => {
    const start = at ? new Date(at) : null, end = back && what !== "letter" ? new Date(back) : null, one = (p: string) => pieces.find((x) => x.id === p)?.title ?? "";
    let data: PlanData = {}, label = "", bad = "";
    if (what === "sale") {
      const n = Math.round(Number(pct)); if (!(n >= 1 && n <= 90)) bad = t.e.pct; else if (scope === "cat" && !cat) bad = t.e.cat; else if (scope === "ids" && !ids.length) bad = t.e.ids;
      data = { percent: n, ...(scope === "all" ? { all: true } : scope === "cat" ? { category: cat } : { ids }), ...(offer.trim() ? { name: offer.trim() } : {}) };
      label = `−${n}% · ${offer.trim() || (scope === "all" ? t.allP : scope === "cat" ? categories.find((c) => c.slug === cat)?.label ?? cat : ids.length === 1 ? one(ids[0]!) : t.pieces.replace("{n}", String(ids.length)))}`;
    } else if (what === "piece_on" || what === "piece_off") { if (!ids.length) bad = t.e.ids; data = { ids }; label = ids.slice(0, 2).map(one).join(", ") + (ids.length > 2 ? ` +${ids.length - 2}` : ""); }
    else if (what === "banner") { if (!strip.pl.trim()) bad = t.e.strip; data = { pl: strip.pl.trim(), en: strip.en.trim() || strip.pl.trim(), it: strip.it.trim() || strip.pl.trim() }; label = data[loc] || data.pl!; }
    else if (what === "feature") { if (!feat) bad = t.e.feat; data = { key: feat, on: fOn }; label = `${fNow?.label ?? feat}: ${fOn ? t.on : t.off}`; }
    else if (what === "campaign") { if (!slug) bad = t.e.camp; data = { slug }; label = campaigns.find((c) => c.slug === slug)?.title || slug; }
    else { if (!let_) bad = t.e.let; data = { letter: let_ }; label = letters.find((x) => x.id === let_)?.title ?? ""; }
    if (!bad && (!start || Number.isNaN(start.getTime()))) bad = t.e.at;
    if (!bad && end && end <= start!) bad = t.e.back;
    setErr(bad); if (bad) return;
    setBusy(true);
    const { error } = await supabaseBrowser().from("planned_changes" as never).insert({ what, label: label.slice(0, 200), data, at: start!.toISOString(), back_at: end?.toISOString() ?? null } as never);
    setBusy(false);
    if (error) return toast(error.message, "error");
    toast(t.saved); setAt(""); setBack(""); setIds([]); setStrip({ pl: "", en: "", it: "" }); setOffer(""); void load();
  };
  const twice = (k: string) => { if (sure === k) return true; setSure(k); setTimeout(() => setSure((x) => (x === k ? "" : x)), 4000); return false; };
  const act = async (p: Planned) => {
    if (!twice(p.id)) return;
    const sb = supabaseBrowser(), { error } = p.status === "on" ? await sb.rpc("plan_end" as never, { p_id: p.id } as never) : await sb.from("planned_changes" as never).delete().eq("id", p.id);
    toast(error ? error.message : p.status === "on" ? t.ended : t.gone, error ? "error" : undefined); setSure(""); void load();
  };
  const mine = (p: Planned) => can.includes(p.what);
  const about = (p: Planned) => p.what === "sale" ? (p.data.all ? t.allP : p.data.category ? t.catP.replace("{c}", categories.find((c) => c.slug === p.data.category)?.label ?? p.data.category) : t.pieces.replace("{n}", String(p.data.ids?.length ?? 0))) : p.data.ids ? t.pieces.replace("{n}", String(p.data.ids.length)) : "";
  const row = (p: Planned) => (
    <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4">
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="text-[13px] text-[#8A6A33] dark:text-[#D9B978]">{t.w[p.what]}{about(p) && `, ${about(p).charAt(0).toLowerCase()}${about(p).slice(1)}`}</p>
        <p className="mt-0.5 font-display text-xl leading-tight break-words">{p.label || t.w[p.what]}</p>
        <p className={cn("mt-1 text-[15px] leading-snug", p.status === "failed" ? "text-[#9A3B2E] dark:text-[#E9A79A]" : "text-black/65 dark:text-white/65")}>
          {p.status === "failed" ? t.failed.replace("{e}", t.err[p.error ?? ""] ?? p.error ?? "") : p.status === "stopped" ? t.stopped : p.status === "done" ? t.done.replace("{d}", day(p.done_at ?? p.at)) : p.back_at ? `${t.from.replace("{d}", day(p.at))} ${t.until.replace("{d}", day(p.back_at))}` : day(p.at)}
        </p>
      </div>
      {mine(p) && <button type="button" onClick={() => void act(p)} className={cn(btnGhost, "shrink-0", sure === p.id && "border-[#9A3B2E] text-[#9A3B2E] dark:text-[#E9A79A]")}>{sure === p.id ? t.sure : p.status === "on" ? t.stop : t.del}</button>}
    </li>
  );
  const on = list.filter((p) => p.status === "on"), wait = list.filter((p) => p.status === "waiting"), done = list.filter((p) => !["on", "waiting"].includes(p.status)).sort((a, b) => (b.done_at ?? b.at).localeCompare(a.done_at ?? a.at)).slice(0, 12);
  const Block = ({ title, items }: { title: string; items: Planned[] }) => (items.length ? <Card title={title}><ul className="-my-4 divide-y divide-black/8 dark:divide-white/10">{items.map(row)}</ul></Card> : null);
  const later = (h: number) => setBack(toInput(new Date((at ? new Date(at) : new Date()).getTime() + h * 3600_000)));
  const pool = what === "piece_on" ? pieces.filter((p) => p.status === "draft") : pieces.filter((p) => p.status === "available");

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {can.length > 0 ? (
        <Card title={t.add}>
          <div className="space-y-6">
            <div role="group" aria-label={t.what}><p className="mb-2 text-[15px]">{t.what}</p><div className="flex flex-wrap gap-2">{can.map((w) => <button key={w} type="button" aria-pressed={what === w} onClick={() => pick(w)} className={chip(what === w)}>{t.w[w]}</button>)}</div><p className="mt-3 max-w-prose text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t.lead[what]}</p></div>

            {what === "sale" && <>
              <Field label={t.percent}><span className="flex flex-wrap items-center gap-2"><input inputMode="numeric" value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, "").slice(0, 2))} className={cn(inputClass, "!w-24 text-lg")} /><span className="text-lg">%</span>{[10, 20, 30, 50].map((n) => <button key={n} type="button" className={quick} onClick={() => setPct(String(n))}>{n}</button>)}</span></Field>
              <div role="group" aria-label={t.to}><p className="mb-2 text-[15px]">{t.to}</p><div className="flex flex-wrap gap-2">{([["all", t.all], ["cat", t.cat], ["ids", t.chosen]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={scope === k} onClick={() => setScope(k)} className={chip(scope === k)}>{n}</button>)}</div></div>
              {scope === "cat" && <div className="flex flex-wrap gap-2">{categories.map((c) => <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} className={chip(cat === c.slug)}>{c.label}</button>)}</div>}
              {scope === "ids" && <PiecePick pieces={pool.filter((p) => p.sale === null)} value={ids} onChange={setIds} />}
              <Field label={t.offer} help={t.offerHint}><input value={offer} maxLength={40} onChange={(e) => setOffer(e.target.value)} className={inputClass} /></Field>
            </>}
            {(what === "piece_on" || what === "piece_off") && (pool.length ? <div><p className="mb-2 text-[15px]">{t.which}</p><PiecePick key={what} pieces={pool} value={ids} onChange={setIds} /></div> : <p className="text-[15px]">{t.noDraft}</p>)}
            {what === "banner" && <div className="space-y-3"><p className="text-[15px]">{t.strip}</p>{(["pl", "en", "it"] as const).map((g) => <label key={g} className="flex items-center gap-3"><span className="w-6 shrink-0 font-mono text-xs uppercase">{g}</span><input lang={g} value={strip[g]} maxLength={160} onChange={(e) => setStrip({ ...strip, [g]: e.target.value })} className={inputClass} /></label>)}</div>}
            {what === "feature" && <div>
              <Field label={t.feat}><input type="search" value={fq} onChange={(e) => setFq(e.target.value)} placeholder={t.feats} className={inputClass} /></Field>
              {shownFeatures.length > 0 && <ul className="mt-2 divide-y divide-black/8 dark:divide-white/10">{shownFeatures.map((x) => <li key={x.key}><button type="button" aria-pressed={feat === x.key} onClick={() => { setFeat(x.key); setFOn(!x.on); }} className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-[15px]"><span>{feat === x.key ? "✓ " : ""}{x.label}</span><span className="shrink-0 text-[13px] text-black/55 dark:text-white/55">{t.now.replace("{s}", x.on ? t.sOn : t.sOff)}</span></button></li>)}</ul>}
              {feat && <div className="mt-3 flex gap-2">{[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={fOn === v} onClick={() => setFOn(v)} className={chip(fOn === v)}>{v ? t.on : t.off}</button>)}</div>}
            </div>}
            {what === "campaign" && (campaigns.length ? <Field label={t.camp}><select value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass}><option value="">…</option>{campaigns.map((c) => <option key={c.slug} value={c.slug}>{c.title || c.slug}</option>)}</select></Field> : <p className="text-[15px]">{t.noCamp}</p>)}
            {what === "letter" && (letters.length ? <Field label={t.let}><select value={let_} onChange={(e) => setLet(e.target.value)} className={inputClass}><option value="">…</option>{letters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></Field> : <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px]">{t.noLet}<Link href="/admin/letters" className={btnGhost}>{t.goLet}</Link></p>)}

            <div><Field label={t.start}><input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={inputClass} /></Field>
              <div className="mt-2 flex flex-wrap gap-1.5"><button type="button" className={quick} onClick={() => setAt(toInput(nextDay(null, 9)))}>{t.d1}</button><button type="button" className={quick} onClick={() => setAt(toInput(nextDay(6, 10)))}>{t.d2}</button>{moments.map((m) => <button key={m.id} type="button" className={quick} onClick={() => setAt(toInput(new Date(Math.ceil(Date.parse(m.at) / 60_000) * 60_000)))}>{m.name}, {fmt.dateTime(new Date(m.at), { day: "numeric", month: "short" })}</button>)}</div></div>
            {what !== "letter" && <div><Field label={t.end} help={t.endHint}><input type="datetime-local" value={back} min={at || undefined} onChange={(e) => setBack(e.target.value)} className={inputClass} /></Field>
              <div className="mt-2 flex flex-wrap gap-1.5"><button type="button" className={quick} onClick={() => later(24)}>{t.h24}</button><button type="button" className={quick} onClick={() => later(72)}>{t.d3}</button><button type="button" className={quick} onClick={() => later(168)}>{t.d7}</button>{back && <button type="button" className={quick} onClick={() => setBack("")}>{t.endNo}</button>}</div></div>}
            {err && <p role="alert" className="text-[15px] text-[#9A3B2E] dark:text-[#E9A79A]">{err}</p>}
            <button type="button" disabled={busy} onClick={() => void save()} className={btnPrimary}>{busy ? t.saving : t.save}</button>
          </div>
        </Card>
      ) : <Card><p className="text-[15px]">{t.ro}</p></Card>}
      <div className="min-w-0 space-y-5">
        <Block title={t.gOn} items={on} />
        {wait.length ? <Block title={t.gWait} items={wait} /> : <Card title={t.gWait}><p className="text-[15px]">{t.none}</p></Card>}
        <Block title={t.gDone} items={done} />
        <p className="max-w-prose px-1 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{t.tick}</p>
      </div>
    </div>
  );
}
