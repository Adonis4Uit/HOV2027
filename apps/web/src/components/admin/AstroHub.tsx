"use client";
// Admin › «Astro, Num, Matrix & Tarot» (owner, 24/12/2026): the search, the three doors, the head of each door, its general switches and its pages.
// Everything saves in the same settings used by the other sections: this only gathers (catalogue: lib/astro-hub.ts).
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { leaveAdmin } from "@/lib/admin-back";
import { AREAS, areaOf, NS_NAMES, type Area, type AreaId, type HubTab } from "@/lib/astro-hub";
import { cn } from "@/lib/cn";
import { FEATURE_DEFS } from "@/lib/features";
import { INTERACTIVE } from "@/lib/interactive";
import type { LabKey, LabSettings } from "@/lib/lab";
import { topicOf } from "@/lib/option-topics";
import { setSetting } from "@/lib/save-setting";
import { SECTION_PATHS, type HomeBlock, type HomeBlockKey, type SectionKey, type Sections } from "@/lib/sections";
import type { PlusTool, VenusPlus } from "@/lib/venus-plus";
import { NAMES as LAB, WHERE } from "./LabManager";
import { B as HOME, S as SECTION } from "./SectionsManager";
import { useToast } from "./Toaster";
import { btnGhost, Card, inputClass } from "./ui";
import { TOOL as PLUS } from "./VenusPlusManager";

type L = "pl" | "en" | "it";
type L3 = Record<L, string>;
const W = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const T = {
  find: W("Szukaj: retro, Księżyc, imię, krzyż…", "Search: back, Moon, name, cross…", "Cerca: retro, Luna, nome, croce…"), findIn: W("Szukaj w: {n}…", "Search in {n}…", "Cerca in {n}…"),
  none: W("Nic nie pasuje. Spróbuj innego słowa.", "Nothing matches. Try another word.", "Nessun risultato. Prova con un'altra parola."), clear: W("Wyczyść", "Clear", "Togli"),
  set: W("Ustawienia", "Settings", "Impostazioni"), ai: W("Odczyty AI", "AI readings", "Letture IA"), on: W("Przełączniki", "Switches", "Interruttori"), "3d": W("3D i interaktywne", "3D and interactive", "3D e interattivi"), pages: W("Strony i teksty", "Pages and texts", "Pagine e testi"), media: W("Obrazy", "Pictures", "Immagini"), more: W("Reszta w panelu", "The rest in the dashboard", "Il resto nella Dashboard"),
  texts: W("Teksty", "Texts", "Testi"), open: W("Otwórz", "Open", "Apri"), other: W("Inne teksty tej strony", "Other texts of this page", "Altri testi di questa pagina"), doors: W("Wszystkie trzy", "All three", "Tutte e tre"), saved: W("Zapisano", "Saved", "Salvato"),
  nOn: W("przełączników", "switches", "interruttori"), n3d: W("rzeczy 3D i interaktywnych", "3D and interactive things", "cose 3D e interattive"), nPages: W("stron", "pages", "pagine"), enter: W("Wejdź", "Go in", "Entra"),
  secs: W("Całe strony", "Whole pages", "Pagine intere"), secsLead: W("Wyłączona strona znika z menu i stopki, a jej adres nie działa.", "A page switched off disappears from menus and footer and its address does not work.", "Una pagina spenta sparisce da menu e footer e il suo indirizzo non funziona."),
  plus: W("Narzędzia nieba", "Tools of the sky", "Strumenti del cielo"), lab: W("Astro-styl (Venus Lab)", "Astro style (Venus Lab)", "Astro-stile (Venus Lab)"), home: W("Bloki na stronie głównej", "Blocks on the Home", "Blocchi nella Home"), homeLead: W("Kolejność bloków zmieniasz w Sekcjach.", "The order of the blocks is in Sections.", "L'ordine dei blocchi si cambia in Sezioni."),
  same: W("To te same ustawienia, które są w innych częściach panelu: zmiana tutaj zmienia je także tam.", "These are the same settings found in the other parts of the dashboard: changing them here changes them there too.", "Sono le stesse impostazioni che trovi nelle altre parti della Dashboard: cambiarle qui le cambia anche lì."),
} as const;
const useL = () => { const l = useLocale(); return (["pl", "en", "it"].includes(l) ? l : "en") as L; };
const plain = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "");
const FEATURE = new Map(FEATURE_DEFS.map((d) => [d.key as string, d.label]));
const nsName = (ns: string, L: L) => (NS_NAMES[ns] ?? FEATURE.get(ns[0]!.toLowerCase() + ns.slice(1)))?.[L] ?? ns;
const switchesOf = (a: Area) => FEATURE_DEFS.filter((d) => a.topics.includes(topicOf(d.key).id));
const thingsOf = (a: Area) => INTERACTIVE.filter((x) => a.themes.includes(x.theme));

type Hit = { kind: HubTab | "more"; name: string; sub: string; href: string; hay: string; icon: IconName };
/** Everything that can be found in a door, with the address that opens on it. */
function index(a: Area, L: L, can: string[]): Hit[] {
  const at = (t: string, more = "") => `/admin/astro/${a.id}?t=${t}${more}`, out: Hit[] = [], ok = (s: string) => can.includes(s);
  const add = (kind: Hit["kind"], name: string, sub: string, href: string, icon: IconName, words = "") => out.push({ kind, name, sub, href, icon, hay: plain(`${name} ${sub} ${words}`) });
  for (const s of a.settings) if (ok(a.id === "astrology" ? (s.tab === "palette" ? "venustraits" : s.tab === "symbols" ? "sections" : "oracle") : "oracle")) add("set", s.name[L], s.info[L], at("set", `&tab=${s.tab}`), "settings", `${s.words} ${s.name.en}`);
  if (ok("ai")) add("ai", T.ai[L], W("Modele, prompty, terminal, próby i koszty pogłębionych odczytów", "Models, prompts, terminal, tests and costs of the deep readings", "Modelli, prompt, terminale, prove e costi delle letture approfondite")[L], at("ai"), "star", "ai ia modele modelli models prompt prompty terminal terminale log dziennik registro diary lettura approfondita deep reading odczyt token koszt costo cost");
  if (ok("sections")) { for (const k of a.sections) add("on", SECTION[k].name[L], SECTION[k].help[L], at("on", `#s-${k}`), SECTION[k].icon, SECTION[k].name.en); for (const k of a.home) add("on", HOME[k][L], T.home[L], at("on", `#s-${k}`), "filter", HOME[k].en); }
  if (ok("plus")) for (const k of a.plus) add("on", PLUS[k].name[L], T.plus[L], at("on", `#s-${k}`), "filter", PLUS[k].name.en);
  if (ok("lab")) for (const k of a.lab) add("on", LAB[k][L], T.lab[L], at("on", `#s-${k}`), "filter", LAB[k].en);
  if (ok("options")) for (const d of switchesOf(a)) add("on", d.label[L], d.hint[L], at("on", `#f-${d.key}`), "filter", `${d.key} ${d.label.en}`);
  if (ok("interactive")) for (const x of thingsOf(a)) add("3d", x.title[L], x.what[L], at("3d", `#x-${x.id}`), "globe", `${x.id} ${x.title.en}`);
  for (const p of a.pages) { add("pages", p.name[L], p.path, at("pages", `#p-${p.path.replace(/\W+/g, "-")}`), "eye", p.name.en); if (ok("content")) for (const ns of p.texts) add("pages", `${T.texts[L]}: ${nsName(ns, L)}`, p.name[L], `/admin/content?ns=${ns}`, "edit", ns); }
  for (const t of a.tools) if (ok(t.sec)) add("more", t.name[L], t.info[L], t.href, t.icon, t.name.en);
  return out;
}

/** One search over a door, or over the three. */
export function HubSearch({ area, can }: { area?: AreaId; can: string[] }) {
  const L = useL(), [q, setQ] = useState(""), one = area && areaOf(area);
  const all = useMemo(() => (one ? [one] : AREAS).flatMap((a) => index(a, L, can).map((x) => ({ ...x, a }))), [one, L, can]);
  const words = plain(q).split(/\s+/).filter(Boolean), seen = new Set<string>();
  const hits = words.length ? all.filter((x) => words.every((w) => x.hay.includes(w))).filter((x) => { const k = `${x.kind}|${x.href.startsWith("/admin/astro") ? x.name : x.href}`; if (seen.has(k)) return false; seen.add(k); return true; }) : [];
  const rank = (x: Hit) => (plain(x.name).startsWith(words[0] ?? "") ? 0 : words.every((w) => plain(x.name).includes(w)) ? 1 : 2);
  return (
    <div>
      <div className="flex gap-2"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={one ? T.findIn[L].replace("{n}", one.name[L]) : T.find[L]} aria-label={one ? T.findIn[L].replace("{n}", one.name[L]) : T.find[L]} className={cn(inputClass, "h-12 text-base")} />{q && <button type="button" onClick={() => setQ("")} className={cn(btnGhost, "h-12")}>{T.clear[L]}</button>}</div>
      {words.length > 0 && (
        <Card className="mt-3">
          {!hits.length ? <p className="text-sm">{T.none[L]}</p> : (["set", "ai", "on", "3d", "pages", "more"] as const).map((k) => {
            const list = hits.filter((x) => x.kind === k).sort((a, b) => rank(a) - rank(b)).slice(0, 10);
            return list.length > 0 && (
              <section key={k} className="mb-5 last:mb-0">
                <h2 className="text-sm font-medium text-[#8A6A33] dark:text-[#C6A15B]">{T[k][L]}</h2>
                <ul className="mt-1 grid gap-x-6 md:grid-cols-2">{list.map((x) => <li key={x.href + x.name}><a href={`/${L}${x.href}`} onClick={() => setQ("")} className="flex min-h-11 items-start gap-3 rounded-lg p-2 hover:bg-black/[0.04] dark:hover:bg-white/10"><Icon name={x.icon} className="mt-1 h-4 w-4 shrink-0 text-[#B08D57]" /><span className="min-w-0"><span className="block text-[15px] leading-snug">{x.name}</span><span className="line-clamp-2 text-[13px] leading-snug text-black/60 dark:text-white/60">{one ? x.sub : `${x.a.name[L]} · ${x.sub}`}</span></span></a></li>)}</ul>
              </section>
            );
          })}
        </Card>
      )}
    </div>
  );
}

/** The first screen: three doors. */
export function HubDoors({ pics, can }: { pics: Record<AreaId, string>; can: string[] }) {
  const L = useL();
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {AREAS.map((a) => (
        <section key={a.id} className="flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white dark:border-white/10 dark:bg-white/[0.03]">
          <Link href={`/admin/astro/${a.id}`} className="group relative block h-44 overflow-hidden bg-[#111014] text-white lg:h-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pics[a.id]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <span className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3"><span className="font-display text-3xl leading-none">{a.name[L]}</span><span className="shrink-0 rounded-full bg-[#C6A15B] px-4 py-2 text-sm text-black">{T.enter[L]}</span></span>
          </Link>
          <div className="flex flex-1 flex-col p-5">
            <p className="text-[15px] leading-relaxed text-black/75 dark:text-white/75">{a.lead[L]}</p>
            <ul className="mt-3 divide-y divide-black/[0.06] dark:divide-white/10">
              {([...a.settings.map((s) => [`set&tab=${s.tab}`, s.name[L], a.id === "astrology" ? (s.tab === "palette" ? "venustraits" : s.tab === "symbols" ? "sections" : "oracle") : "oracle"]), ["ai", T.ai[L], "ai"], ["on", `${T.on[L]} · ${switchesOf(a).length + a.sections.length + a.plus.length + a.lab.length + a.home.length}`, "options"], ["3d", `${T["3d"][L]} · ${thingsOf(a).length}`, "interactive"], ["pages", `${T.pages[L]} · ${a.pages.length}`, ""], ["media", T.media[L], "media"]] as [string, string, string][]).filter(([, , s]) => !s || can.includes(s)).map(([t, name]) => (
                <li key={t}><Link href={`/admin/astro/${a.id}?t=${t}`} className="flex min-h-11 items-center justify-between gap-3 text-[15px] hover:text-[#8A6A33] dark:hover:text-[#C6A15B]"><span>{name}</span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-50" /></Link></li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}

/** Head of a door: the other doors, the search, the tabs. */
export function HubHead({ area, tab, tabs, can }: { area: AreaId; tab: HubTab; tabs: HubTab[]; can: string[] }) {
  const L = useL(), pill = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full px-3.5 text-[15px] whitespace-nowrap transition sm:px-4", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/65 hover:bg-black/5 dark:text-white/65 dark:hover:bg-white/5");
  return (
    <div className="mb-6 space-y-3">
      <nav className="flex flex-wrap gap-x-6 text-[15px]"><Link href="/admin/astro" className="inline-flex min-h-11 items-center gap-2 text-black/65 underline-offset-4 hover:underline dark:text-white/65"><Icon name="arrow" className="h-4 w-4 rotate-180" />{T.doors[L]}</Link>{AREAS.filter((a) => a.id !== area).map((a) => <Link key={a.id} href={`/admin/astro/${a.id}`} className="inline-flex min-h-11 items-center gap-2 text-black/65 underline-offset-4 hover:underline dark:text-white/65"><Icon name={a.icon} className="h-4 w-4 text-[#B08D57]" />{a.name[L]}</Link>)}</nav>
      <HubSearch area={area} can={can} />
      <nav className="flex flex-wrap gap-1 border-b border-black/10 pb-2 max-sm:-mx-2 dark:border-white/10">{tabs.map((t) => <Link key={t} href={`/admin/astro/${area}?t=${t}`} aria-current={t === tab ? "page" : undefined} className={pill(t === tab)}>{T[t][L]}</Link>)}</nav>
    </div>
  );
}

/** Whole pages, tools of the sky, Venus Lab and blocks of the Home that belong to a door. */
export function HubSwitches({ area, initial, can }: { area: AreaId; initial: { sections: Sections; plus: VenusPlus; lab: LabSettings; home: HomeBlock[] }; can: string[] }) {
  const a = areaOf(area)!, L = useL(), toast = useToast(), [st, setSt] = useState(initial), [busy, setBusy] = useState("");
  const save = async (id: string, next: typeof st, key: string, value: unknown) => { const before = st; setSt(next); setBusy(id); const r = await setSetting(key, value); setBusy(""); if (!r.ok) setSt(before); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); };
  const row = (k: string, name: string, info: string, on: boolean, flip: () => void, to?: string) => (
    <li key={k} id={`s-${k}`} className="flex scroll-mt-24 items-start justify-between gap-4 py-3 target:rounded-lg target:bg-[#C6A15B]/15 target:px-2 target:ring-2 target:ring-[#C6A15B]">
      <span className="min-w-0"><span className="block text-[15px] leading-6 font-medium">{to && !to.includes("…") ? <a href={`/${L}${to}`} target="_blank" rel="noreferrer" title={T.open[L]} className="inline-flex items-start gap-1.5 underline-offset-4 hover:underline">{name}<Icon name="external" className="mt-1.5 h-3.5 w-3.5 shrink-0 opacity-50" /></a> : name}</span>{info && <span className="mt-0.5 block text-[13px] leading-relaxed text-black/60 dark:text-white/60">{info}</span>}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={name} disabled={busy === k} onClick={flip} className="-m-2 shrink-0 p-2 disabled:opacity-50"><span className={cn("relative block h-6 w-11 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/20 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span></button>
    </li>
  );
  const box = (title: string, lead: string, rows: React.ReactNode) => <section className="mb-6 break-inside-avoid rounded-xl border border-black/[0.08] bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]"><h2 className="text-base font-medium">{title}</h2>{lead && <p className="mt-1 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{lead}</p>}<ul className="mt-2 divide-y divide-black/[0.06] dark:divide-white/10">{rows}</ul></section>;
  return (
    <div className="gap-6 lg:columns-2">
      {can.includes("sections") && a.sections.length > 0 && box(T.secs[L], T.secsLead[L], a.sections.map((k: SectionKey) => { const on = st.sections[k] !== false; return row(k, SECTION[k].name[L], SECTION[k].help[L], on, () => { const sections = { ...st.sections, [k]: !on }; void save(k, { ...st, sections }, "sections", sections); }, SECTION_PATHS[k]); }))}
      {can.includes("plus") && a.plus.length > 0 && box(T.plus[L], "", a.plus.map((k: PlusTool) => { const on = st.plus.tools[k] !== false; return row(k, PLUS[k].name[L], "", on, () => { const plus = { ...st.plus, tools: { ...st.plus.tools, [k]: !on } }; void save(k, { ...st, plus }, "venus_plus", plus); }, PLUS[k].where); }))}
      {can.includes("lab") && a.lab.length > 0 && box(T.lab[L], "", a.lab.map((k: LabKey) => { const on = st.lab[k] !== false; return row(k, LAB[k][L], "", on, () => { const lab = { ...st.lab, [k]: !on }; void save(k, { ...st, lab }, "lab", lab); }, WHERE[k]); }))}
      {can.includes("sections") && a.home.length > 0 && box(T.home[L], T.homeLead[L], a.home.map((k: HomeBlockKey) => { const on = st.home.find((x) => x.key === k)?.visible !== false; return row(k, HOME[k][L], "", on, () => { const home = st.home.map((x) => (x.key === k ? { ...x, visible: !on } : x)); void save(k, { ...st, home }, "home_blocks", home); }); }))}
    </div>
  );
}

/** Pages of a door: open them, edit their texts; and the other tools of the dashboard about them. */
export function HubPages({ area, can }: { area: AreaId; can: string[] }) {
  const a = areaOf(area)!, L = useL(), go = (e: React.MouseEvent, to: string) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); leaveAdmin(to); };
  const link = "inline-flex min-h-11 items-center gap-1.5 text-[15px] text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]", tools = a.tools.filter((t) => can.includes(t.sec));
  return (
    <div className="space-y-6">
      <ul className="grid gap-3 lg:grid-cols-2">
        {a.pages.map((p) => { const to = `/${L}${p.path}`; return (
          <li key={p.path} id={`p-${p.path.replace(/\W+/g, "-")}`} className="scroll-mt-24 rounded-xl border border-black/[0.08] bg-white p-4 target:ring-2 target:ring-[#C6A15B] dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-base leading-snug font-medium">{p.name[L]}</p>
            <p className="mt-0.5 text-[13px] break-all text-black/55 dark:text-white/55">{p.path}</p>
            <div className="mt-1 flex flex-wrap gap-x-6"><a href={to} onClick={(e) => go(e, to)} className={link}>{T.open[L]}</a>{can.includes("content") && <Link href={`/admin/content?ns=${p.texts[0]}`} className={link}>{T.texts[L]}: {nsName(p.texts[0]!, L)}</Link>}</div>
            {can.includes("content") && p.texts.length > 1 && <details className="group border-t border-black/[0.06] dark:border-white/10"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[14px] text-black/70 dark:text-white/70 [&::-webkit-details-marker]:hidden"><span>{T.other[L]} · {p.texts.length - 1}</span><span aria-hidden className="transition-transform group-open:rotate-180">⌄</span></summary><ul className="grid gap-x-6 pb-1 sm:grid-cols-2">{p.texts.slice(1).map((ns) => <li key={ns}><Link href={`/admin/content?ns=${ns}`} className="flex min-h-11 items-center text-[15px] leading-snug hover:text-[#8A6A33] hover:underline dark:hover:text-[#C6A15B]">{nsName(ns, L)}</Link></li>)}</ul></details>}
          </li>
        ); })}
      </ul>
      {tools.length > 0 && <section><h2 className="font-display text-2xl">{T.more[L]}</h2><ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{tools.map((t) => <li key={t.href + t.name.en}><Link href={t.href} className="flex h-full items-start gap-3 rounded-xl border border-black/10 p-4 transition hover:border-[#B08D57] dark:border-white/10"><Icon name={t.icon} className="mt-0.5 h-5 w-5 shrink-0 text-[#B08D57]" /><span><span className="block text-[15px] font-medium">{t.name[L]}</span><span className="mt-1 block text-[13.5px] leading-relaxed text-black/65 dark:text-white/65">{t.info[L]}</span></span></Link></li>)}</ul></section>}
    </div>
  );
}

export function HubNote() { const L = useL(); return <p className="mt-6 max-w-3xl text-[13px] leading-relaxed text-black/60 dark:text-white/60">{T.same[L]}</p>; }

/** How the signs are drawn on the site: fine lines or the gold emblems (setting `zodiac_style`). */
export function SignSymbols({ value }: { value: "line" | "emblem" }) {
  const L = useL(), toast = useToast(), [cur, setCur] = useState(value), [busy, setBusy] = useState(false);
  const put = async (v: typeof value) => { setBusy(true); const r = await setSetting("zodiac_style", v); setBusy(false); if (r.ok) setCur(v); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); };
  return (
    <Card title={areaOf("astrology")!.settings[1]!.name[L]}>
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">{([["line", W("Cienkie linie", "Fine lines", "Linee sottili")], ["emblem", W("Złote emblematy", "Gold emblems", "Emblemi d'oro")]] as const).map(([v, n]) => (
        <button key={v} type="button" role="radio" aria-checked={cur === v} disabled={busy} onClick={() => cur !== v && void put(v)} className={cn("rounded-xl border p-4 text-left", cur === v ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
          <span className="flex gap-3 text-[#B08D57]">{(["aries", "taurus", "gemini", "cancer", "leo"] as const).map((s) => v === "line" ? <Icon key={s} name={s} className="h-8 w-8" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img key={s} src={`/media/emblems/${s}.webp`} alt="" className="h-8 w-8 object-contain" />)}</span>
          <span className="mt-3 block text-[15px] font-medium">{n[L]}</span>
        </button>
      ))}</div>
    </Card>
  );
}
