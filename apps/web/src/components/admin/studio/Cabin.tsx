"use client";
// E1, E2, E5: the test cabin. A reading with the cards or the person you choose, on the real page as the customer sees it; touch a sentence and its text opens, ready to correct.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { LibGroup, LibHit } from "@/lib/library";
import { TOPICS, type Topic } from "@/lib/spreads";
import type { Lang } from "@/lib/tarot";
import { WAYS, type Way } from "@/lib/tarot-rooms";
import { LibrarySheet } from "../LibraryTools";
import { btnGhost, btnPrimary, Card, inputClass } from "../ui";
import { field, l, LANG_NAME, LANGS, pill, soft, studio, useL } from "./kit";

export type CabinSpread = { id: string; room: "classic" | "couture"; name: string; pos: string[]; duo?: boolean };
type About = "classic" | "couture" | "number" | "matrix" | "sky";
type Hit = { id: string; k: string; sheet: string; label: string; group: LibGroup; found: string; hit: LibHit | null };
const T = {
  lead: l("Wybierz karty albo osobę i zobacz czytanie tak, jak widzi je klientka. Nic się nie zapisuje i nic nie kosztuje.", "Choose the cards or the person and see the reading as the customer sees it. Nothing is saved, nothing is paid.", "Scegli le carte o la persona e guarda la lettura come la vede la cliente. Non si salva niente e non si paga niente."),
  classic: l("Tarot", "Tarot", "Tarocchi"), couture: l("Tarot Couture", "Tarot Couture", "Tarocchi Couture"), number: l("Liczby", "Numbers", "Numeri"), matrix: l("Matryca", "Matrix", "Matrice"), sky: l("Karta urodzenia", "Birth chart", "Carta natale"),
  spread: l("Rozkład", "Spread", "Stesa"), topic: l("Temat", "Subject", "Argomento"), general: l("Ogólnie", "General", "Generale"), love: l("Miłość", "Love", "Amore"), work: l("Praca", "Work", "Lavoro"), money: l("Pieniądze", "Money", "Soldi"), self: l("Ja", "Myself", "Io"),
  way: l("Karta odwrócona", "Reversed card", "Carta rovesciata"), contrary: l("Przeciwieństwo", "The opposite", "Il contrario"), inner: l("Zatrzymana w środku", "Held back inside", "Trattenuta dentro"), slow: l("Ciszej", "In a lower voice", "A voce più bassa"), q: l("Pytanie", "Question", "Domanda"),
  cards: l("Karty", "Cards", "Carte"), rev: l("odwrócona", "reversed", "rovesciata"), draw: l("Wylosuj", "Draw at random", "Pesca a caso"), date: l("Data urodzenia", "Date of birth", "Data di nascita"), name: l("Imię i nazwisko", "First name and surname", "Nome e cognome"), time: l("Godzina", "Time", "Ora"), city: l("Miejsce urodzenia", "Place of birth", "Luogo di nascita"), cityPh: l("np. Kraków", "e.g. Kraków", "es. Pescara"), cityNo: l("Nie znaleziono miejsca.", "No place found.", "Nessun luogo trovato."),
  style: l("Wersja o stylu", "The version about style", "La versione sullo stile"), show: l("Pokaż czytanie", "Show the reading", "Mostra la lettura"), three: l("Trzy języki obok siebie", "Three languages side by side", "Tre lingue affiancate"), phone: l("Telefon", "Phone", "Telefono"), desk: l("Komputer", "Computer", "Computer"),
  src: l("Skąd jest to zdanie?", "Where does this sentence come from?", "Da dove viene questa frase?"), srcOn: l("Dotknij zdania w czytaniu: otworzy się jego tekst.", "Touch a sentence in the reading: its text opens.", "Tocca una frase nella lettura: si apre il suo testo."), srcOff: l("Włącz, żeby dotykać zdań. Wyłącz, żeby używać strony jak klientka.", "Switch it on to touch the sentences, off to use the page as a customer.", "Accendilo per toccare le frasi, spegnilo per usare la pagina come una cliente."),
  none: l("To zdanie nie jest z biblioteki: to napis strony. Znajdziesz go w Tekstach.", "This sentence is not in the library: it is a text of the page. You find it in Texts.", "Questa frase non è nella biblioteca: è una scritta della pagina. La trovi nei Testi."), texts: l("Szukaj w Tekstach", "Search in Texts", "Cerca nei Testi"), look: l("Szukam…", "Looking…", "Cerco…"), again: l("Odśwież", "Reload", "Ricarica"), full: l("Otwórz całą stronę", "Open the whole page", "Apri la pagina intera"), twice: l("Każda karta może wyjść tylko raz.", "Each card can come out only once.", "Ogni carta può uscire una volta sola."), wait: l("Ładuję stronę…", "Loading the page…", "Carico la pagina…"),
} as const;
const PATH: Record<About, [string, string]> = { classic: ["/tarot", "#room"], couture: ["/tarot/couture", "#room"], number: ["/numerology", "#numbers"], matrix: ["/matrix", "#calc"], sky: ["/astrology/chart", "#sheet"] };
const KEEP = "hov.cabin";
type State = { about: About; spread: Record<"classic" | "couture", string>; cards: { n: number; rev: boolean }[]; topic: Topic; way: Way; q: string; date: string; name: string; time: string; city: CityOption | null; style: boolean };

/** The real page at the real width of a device, made smaller to fit the column. */
function Frame({ src, w, h, lang, bump, title, wait, onDoc, onOpen }: { /** Empty: its turn has not come yet. */ src: string; onOpen: () => void; w: number; h: number; lang?: string; bump: number; title: string; wait: string; onDoc: (w: Window) => () => void }) {
  const host = useRef<HTMLDivElement>(null), ref = useRef<HTMLIFrameElement>(null), [box, setBox] = useState(0), [busy, setBusy] = useState(true), off = useRef<(() => void) | null>(null), scale = box ? Math.min(1, box / w) : 0;
  useEffect(() => { const e = host.current; if (!e) return; const o = new ResizeObserver(() => setBox(e.clientWidth)); o.observe(e); return () => o.disconnect(); }, []);
  useEffect(() => { setBusy(true); }, [src, bump]);
  useEffect(() => { const x = ref.current?.contentWindow; if (!busy && x) { off.current?.(); off.current = onDoc(x); } return () => { off.current?.(); off.current = null; }; }, [busy, onDoc]);
  return (
    <figure className="min-w-0" style={{ maxWidth: w }}>
      {lang && <figcaption className="mb-2 text-[15px] font-medium">{lang}</figcaption>}
      <div ref={host} className="relative overflow-hidden rounded-2xl bg-black/5 shadow-[0_0_0_1px_rgba(0,0,0,.12)] dark:shadow-[0_0_0_1px_rgba(255,255,255,.18)]" style={{ height: h * (scale || 0.5) }}>
        {scale > 0 && src && <iframe key={`${src}|${bump}`} ref={ref} src={src} title={title} onLoad={(e) => { setBusy(false); onOpen(); const d = e.currentTarget.contentDocument?.documentElement; if (d) { d.style.scrollbarWidth = "none"; d.style.scrollbarGutter = "auto"; } }} className="origin-top-left border-0 bg-white" style={{ width: w, height: h, transform: `scale(${scale})` }} />}
        {busy && <p role="status" className="absolute inset-0 flex items-center justify-center bg-white/80 text-[16px] dark:bg-[#17151A]/80">{wait}</p>}
      </div>
    </figure>
  );
}

export function Cabin({ spreads, cards, groups, ways }: { spreads: CabinSpread[]; cards: string[]; groups: Record<LibGroup, string>; ways: Way }) {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], first = (r: "classic" | "couture") => spreads.find((s) => s.room === r)?.id ?? "";
  const [s, setS] = useState<State>({ about: "classic", spread: { classic: first("classic"), couture: first("couture") }, cards: [], topic: "general", way: ways, q: "", date: "", name: "", time: "", city: null, style: false });
  const [lang, setLang] = useState<Lang | "all">(L), [dev, setDev] = useState<"phone" | "desk">("phone"), [on, setOn] = useState(false), [bump, setBump] = useState(0), [turn, setTurn] = useState(0), [src, setSrc] = useState(true), [hits, setHits] = useState<{ text: string; list: Hit[] | null } | null>(null), panel = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const put = (x: Partial<State>) => { setS((v) => ({ ...v, ...x })); setOn(false); }, card = s.about === "classic" || s.about === "couture", room = s.about === "couture" ? "couture" : "classic", plan = spreads.find((x) => x.id === s.spread[room]) ?? spreads.find((x) => x.room === room);
  const draw = useCallback((n: number) => { const a = Array.from({ length: 78 }, (_, i) => i + 1); for (let i = 0; i < n; i++) { const j = i + Math.floor(Math.random() * (78 - i)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a.slice(0, n).map((x) => ({ n: x, rev: Math.random() < 0.3 })); }, []);
  // What was tried last comes back, in this tab only.
  useEffect(() => { try { const k = JSON.parse(sessionStorage.getItem(KEEP) ?? "null") as State | null; if (k) setS((v) => ({ ...v, ...k })); } catch { /* nothing kept */ } }, []);
  useEffect(() => { if (plan && s.cards.length !== plan.pos.length) setS((v) => ({ ...v, cards: draw(plan.pos.length) })); }, [plan, s.cards.length, draw]);
  const twice = card && new Set(s.cards.map((c) => c.n)).size !== s.cards.length, ready = card ? !!plan && !twice : /^\d{4}-\d{2}-\d{2}$/.test(s.date);

  // What the page finds when it opens. A room takes its reading out of the tab as soon as it starts, so three languages wait for each other and find it again.
  const lay = () => {
    try {
      for (const k of ["hov-intro", "hov-open-app", "hov-open-site"]) sessionStorage.setItem(k, "1");
      if (card && plan) sessionStorage.setItem(`hov.room.${room}`, JSON.stringify({ spread: plan.id, topic: s.topic, size: 78, rev: true, q: s.q, way: s.way, drawn: s.cards, back: true, ...(plan.duo ? { names: ["A", "B"] } : {}) }));
      else sessionStorage.setItem("hov.sheet", JSON.stringify({ date: s.date, name: s.name, time: s.time, city: s.city }));
    } catch { /* storage closed */ }
  };
  const taken = () => { try { return !/"back":true/.test(sessionStorage.getItem(`hov.room.${room}`) ?? ""); } catch { return true; } };
  const next = (i: number) => { if (lang !== "all" || !card) return setTurn(9); let n = 0; const go = () => { if (n++ < 60 && !taken()) return setTimeout(go, 200); setTimeout(() => { lay(); setTurn(i + 1); }, 400); }; go(); };
  const show = () => {
    try { sessionStorage.setItem(KEEP, JSON.stringify(s)); } catch { /* storage closed */ }
    lay(); setTurn(0); setHits(null); setOn(true); setBump((n) => n + 1); setTimeout(() => stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const urls = useMemo(() => { const [p, h] = PATH[s.about], path = !card && s.style ? `${p}/couture#sheet` : `${p}${h}`; return (lang === "all" ? LANGS : [lang]).map((g) => [g, `/${g}${path}`] as const); }, [s.about, s.style, card, lang]);

  // After a save the sheets are read again, so that a second correction starts from the first one; the reading too is composed anew.
  const [fresh, setFresh] = useState(0);
  const saved = async () => {
    const list = await Promise.all((hits?.list ?? []).map(async (h) => { const r = await studio<{ hit: LibHit }>({ op: "sheet", id: h.id, k: h.k, ui: L }); return r.ok ? { ...h, hit: r.hit } : h; }));
    setHits((x) => x && { ...x, list }); setFresh((n) => n + 1); setBump((n) => n + 1);
  };
  const srcRef = useRef(src); srcRef.current = src;
  const watch = useCallback((g: Lang) => (w: Window) => {
    const d = w.document, css = d.createElement("style"); css.textContent = "html.hov-lab p,html.hov-lab li,html.hov-lab h2,html.hov-lab h3,html.hov-lab h4{cursor:help} html.hov-lab .hov-lab-x{outline:2px solid #C9A46A;outline-offset:5px;border-radius:4px}"; d.head.append(css);
    const paint = () => d.documentElement.classList.toggle("hov-lab", srcRef.current); paint(); const id = w.setInterval(paint, 400);
    let tries = 0; const go = w.setInterval(() => { const x = d.querySelector<HTMLElement>("[data-i='0']"); if (x) x.closest("section")?.scrollIntoView(); if (x || ++tries > 30) w.clearInterval(go); }, 500);
    const tap = (e: MouseEvent) => {
      if (!srcRef.current) return;
      const at = e.target as HTMLElement, el = (at.closest?.("p,li,h1,h2,h3,h4,dd,dt,figcaption,summary") ?? at) as HTMLElement, text = (el.innerText ?? "").trim();
      if (!text || text.length > 4000) return;
      e.preventDefault(); e.stopImmediatePropagation();
      d.querySelectorAll(".hov-lab-x").forEach((x) => x.classList.remove("hov-lab-x")); el.classList.add("hov-lab-x");
      setHits({ text, list: null });
      void studio<{ hits: Hit[] }>({ op: "trace", text, lang: g, ui: L }).then((r) => { setHits({ text, list: r.ok ? r.hits : [] }); panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
    };
    w.addEventListener("click", tap, true);
    return () => { try { w.removeEventListener("click", tap, true); w.clearInterval(id); w.clearInterval(go); } catch { /* the page has gone */ } };
  }, [L]);
  const watchers = useMemo(() => ({ pl: watch("pl"), en: watch("en"), it: watch("it") }), [watch]);

  return (
    <div className="space-y-6">
      <Card>
        <p className={cn(soft, "max-w-3xl")}>{t("lead")}</p>
        <div className="mt-5 flex flex-wrap gap-2">{(["classic", "couture", "number", "matrix", "sky"] as const).filter((k) => k !== "couture" || spreads.some((x) => x.room === "couture")).map((k) => <button key={k} type="button" aria-pressed={s.about === k} onClick={() => put({ about: k })} className={pill(s.about === k)}>{t(k)}</button>)}</div>
        {card && plan ? (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <label className="block min-w-0"><span className={field}>{t("spread")}</span><select value={plan.id} onChange={(e) => put({ spread: { ...s.spread, [room]: e.target.value } })} className={cn(inputClass, "w-full text-[16px]")}>{spreads.filter((x) => x.room === room).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.pos.length})</option>)}</select></label>
              <label className="block min-w-0"><span className={field}>{t("topic")}</span><select value={s.topic} onChange={(e) => put({ topic: e.target.value as Topic })} className={cn(inputClass, "w-full text-[16px]")}>{TOPICS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></label>
              <label className="block min-w-0"><span className={field}>{t("way")}</span><select value={s.way} onChange={(e) => put({ way: e.target.value as Way })} className={cn(inputClass, "w-full text-[16px]")}>{WAYS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></label>
              <label className="block min-w-0"><span className={field}>{t("q")}</span><input data-no-ai value={s.q} maxLength={240} onChange={(e) => put({ q: e.target.value })} className={cn(inputClass, "w-full text-[16px]")} /></label>
            </div>
            <div><div className="mb-3 flex flex-wrap items-center gap-3"><p className="text-[16px] font-medium">{t("cards")}</p><button type="button" onClick={() => put({ cards: draw(plan.pos.length) })} className={btnGhost}>{t("draw")}</button>{twice && <p role="alert" className="text-[15px] text-red-700 dark:text-red-300">{t("twice")}</p>}</div>
              <ol className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">{plan.pos.map((p, i) => { const c = s.cards[i]; return c && (
                <li key={`${plan.id}-${i}`} className="min-w-0"><label htmlFor={`cab-${i}`} className="mb-1.5 block text-[15px] leading-snug">{i + 1}. {p}</label>
                  <div className="flex gap-2"><select id={`cab-${i}`} value={c.n} onChange={(e) => put({ cards: s.cards.map((x, j) => (j === i ? { ...x, n: Number(e.target.value) } : x)) })} className={cn(inputClass, "w-auto min-w-0 flex-1 text-[16px]")}>{cards.map((n, j) => <option key={j} value={j + 1}>{n}</option>)}</select><button type="button" aria-pressed={c.rev} onClick={() => put({ cards: s.cards.map((x, j) => (j === i ? { ...x, rev: !x.rev } : x)) })} className={cn(pill(c.rev), "shrink-0 px-3.5")}>{t("rev")}</button></div></li>
              ); })}</ol></div>
          </div>
        ) : !card && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block min-w-0"><span className={field}>{t("date")}</span><input type="date" min="1900-01-01" value={s.date} onChange={(e) => put({ date: e.target.value })} className={cn(inputClass, "w-full text-[16px]")} /></label>
            {s.about === "number" && <label className="block min-w-0"><span className={field}>{t("name")}</span><input data-no-ai autoComplete="off" value={s.name} maxLength={120} onChange={(e) => put({ name: e.target.value })} className={cn(inputClass, "w-full text-[16px]")} /></label>}
            {s.about === "sky" && <><label className="block min-w-0"><span className={field}>{t("time")}</span><input type="time" value={s.time} onChange={(e) => put({ time: e.target.value })} className={cn(inputClass, "w-full text-[16px]")} /></label><div data-no-ai className="sm:col-span-2"><CityField tone="light" label={<span className="text-[15px] font-medium tracking-normal normal-case">{t("city")}</span>} hint="" placeholder={t("cityPh")} emptyText={t("cityNo")} value={s.city} onChange={(c) => put({ city: c })} /></div></>}
            <button type="button" role="switch" aria-checked={s.style} onClick={() => put({ style: !s.style })} className={cn(pill(s.style), "justify-self-start")}>{t("style")}</button>
          </div>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-black/[0.07] pt-5 dark:border-white/10">
          {LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => setLang(g)} className={pill(lang === g)}>{LANG_NAME[g][L]}</button>)}
          <button type="button" aria-pressed={lang === "all"} onClick={() => setLang("all")} className={pill(lang === "all")}>{t("three")}</button>
          {lang !== "all" && <span className="flex gap-2 sm:ml-3">{(["phone", "desk"] as const).map((k) => <button key={k} type="button" aria-pressed={dev === k} onClick={() => setDev(k)} className={pill(dev === k)}>{t(k)}</button>)}</span>}
          <button type="button" disabled={!ready} onClick={show} className={cn(btnPrimary, "w-full sm:ml-auto sm:w-auto")}>{t("show")}</button>
        </div>
      </Card>

      {on && ready && (
        <div ref={stage} className={cn("grid scroll-mt-24 items-start gap-6", lang === "all" ? "" : dev === "phone" ? "lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]" : "")}>
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-3"><button type="button" role="switch" aria-checked={src} onClick={() => setSrc((v) => !v)} className={pill(src)}><Icon name="search" className="h-4 w-4" /> {t("src")}</button><button type="button" onClick={() => { lay(); setTurn(0); setBump((n) => n + 1); }} className={btnGhost}>{t("again")}</button><p className={cn(soft, "w-full")}>{t(src ? "srcOn" : "srcOff")}</p></div>
            <div className={cn("grid gap-4", lang === "all" && "md:grid-cols-3")}>{urls.map(([g, u], i) => <Frame key={g} src={lang !== "all" || !card || i <= turn ? u : ""} onOpen={() => next(i)} w={lang !== "all" && dev === "desk" ? 1280 : 412} h={lang !== "all" && dev === "desk" ? 860 : 860} lang={lang === "all" ? LANG_NAME[g][L] : undefined} bump={bump} title={`${t(s.about)}, ${g}`} wait={t("wait")} onDoc={watchers[g]} />)}</div>
          </div>
          <div ref={panel} aria-live="polite" className="min-w-0 scroll-mt-24 space-y-4">
            {hits && <blockquote className="border-l-2 border-[#B08D57] pl-4 text-[16px] leading-relaxed whitespace-pre-line">{hits.text.length > 420 ? `${hits.text.slice(0, 420)}…` : hits.text}</blockquote>}
            {hits && !hits.list && <p className={soft}>{t("look")}</p>}
            {hits?.list?.length === 0 && <Card><p className="text-[16px] leading-relaxed">{t("none")}</p><Link href={`/admin/content?tab=search&q=${encodeURIComponent(hits.text.split("\n")[0]!.slice(0, 60))}`} className={cn(btnGhost, "mt-4")}>{t("texts")}</Link></Card>}
            {hits?.list?.map((h) => h.hit && <LibrarySheet key={`${h.id}|${h.k}|${hits.text.slice(0, 40)}|${fresh}`} hit={h.hit} q="" group={`${groups[h.group]} · ${h.label}`} onSaved={() => void saved()} />)}
          </div>
        </div>
      )}
    </div>
  );
}
