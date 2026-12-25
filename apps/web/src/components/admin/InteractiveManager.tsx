"use client";
// Admin › 3D and interactive (owner, 24/12/2026): everything that moves, turns or answers, on the site and in the HOV APP, with what it does,
// how it is used, every place where it is met and one-tap switches: one general, and one for each place when it is in several.
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { leaveAdmin } from "@/lib/admin-back";
import { cn } from "@/lib/cn";
import type { Features } from "@/lib/features";
import { ELSEWHERE, HOW, INTERACTIVE as EVERY, KINDS, splits, THEMES as SUBJECTS, type Interactive, type Kind, type Spot } from "@/lib/interactive";
import type { LabSettings } from "@/lib/lab";
import { offId, PLACES, type PlaceOff, type PlaceSet } from "@/lib/places";
import { setSetting } from "@/lib/save-setting";
import type { HomeBlock, Sections } from "@/lib/sections";
import type { VenusPlus } from "@/lib/venus-plus";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, inputClass } from "./ui";

type L = "pl" | "en" | "it";
const T = {
  search: { pl: "Szukaj: kula, puzzle, profil…", en: "Search: globe, puzzle, profile…", it: "Cerca: globo, puzzle, profilo…" },
  all: { pl: "Wszystko", en: "All", it: "Tutto" }, filters: { pl: "Filtry", en: "Filters", it: "Filtri" },
  theme: { pl: "Temat", en: "Subject", it: "Argomento" }, place: { pl: "Gdzie", en: "Where", it: "Dove" }, state: { pl: "Stan", en: "State", it: "Stato" }, group: { pl: "Pokaż według", en: "Show by", it: "Mostra per" },
  gTheme: { pl: "tematu", en: "subject", it: "argomento" }, gPlace: { pl: "strony", en: "page", it: "pagina" }, gAz: { pl: "nazwy, od A do Z", en: "name, from A to Z", it: "nome, dalla A alla Z" }, gNew: { pl: "daty, od najnowszych", en: "date, newest first", it: "data, dal più nuovo" },
  on: { pl: "Włączone", en: "On", it: "Acceso" }, off: { pl: "Wyłączone", en: "Off", it: "Spento" }, some: { pl: "Częściowo", en: "In part", it: "In parte" },
  sOn: { pl: "Włączone wszędzie", en: "On everywhere", it: "Accesi ovunque" }, sOff: { pl: "Wyłączone", en: "Off", it: "Spenti" }, sSome: { pl: "Wyłączone tylko w niektórych miejscach", en: "Off in some places only", it: "Spenti solo in alcuni posti" }, sMany: { pl: "W kilku miejscach", en: "In several places", it: "Presenti in più posti" },
  site: { pl: "Strona", en: "Site", it: "Sito" }, account: { pl: "Konto", en: "Account", it: "Account" }, app: { pl: "HOV APP", en: "HOV APP", it: "HOV APP" }, allSite: { pl: "Cała strona", en: "The whole site", it: "Tutto il sito" }, allApp: { pl: "Cała HOV APP", en: "The whole HOV APP", it: "Tutta la HOV APP" }, allAcc: { pl: "Całe konto", en: "The whole account", it: "Tutto l'account" },
  how: { pl: "Jak się używa", en: "How it is used", it: "Come si usa" }, where: { pl: "Gdzie jest", en: "Where it is", it: "Dove si trova" }, many: { pl: "To samo w {n} miejscach: każde ma swój przełącznik.", en: "The same thing in {n} places: each has its own switch.", it: "La stessa cosa in {n} posti: ognuno ha il suo interruttore." },
  one: { pl: "Jeden przełącznik dla wszystkich miejsc.", en: "One switch for all the places.", it: "Un interruttore solo per tutti i posti." }, everywhere: { pl: "Na górze ponad 30 stron: Wenus, Tarot, Matryca, Journal i inne.", en: "At the top of more than 30 pages: Venus, Tarot, Matrix, Journal and others.", it: "In cima a più di 30 pagine: Venere, Tarocchi, Matrice, Journal e altre." },
  go: { pl: "Otwórz", en: "Open", it: "Vai" }, offAll: { pl: "Wyłączone wszędzie. Włącz główny przełącznik, aby wybrać miejsca.", en: "Off everywhere. Turn on the main switch to choose the places.", it: "Spento ovunque. Accendi l'interruttore principale per scegliere i posti." },
  gl: { pl: "3D rysowane przez kartę graficzną telefonu", en: "3D drawn by the phone's graphics card", it: "3D disegnato dalla scheda grafica del telefono" }, real: { pl: "prawdziwe 3D", en: "real 3D", it: "3D vero" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" }, none: { pl: "Nic nie pasuje do tych filtrów.", en: "Nothing matches these filters.", it: "Nessun risultato con questi filtri." }, clear: { pl: "Wyczyść filtry", en: "Clear the filters", it: "Togli i filtri" }, more: { pl: "Pokaż więcej", en: "Show more", it: "Mostra altri" },
  things: { pl: "rzeczy", en: "things", it: "cose" }, thing: { pl: "rzecz", en: "thing", it: "cosa" }, bulkOn: { pl: "Włącz te {n}", en: "Turn these {n} on", it: "Accendi questi {n}" }, bulkOff: { pl: "Wyłącz te {n}", en: "Turn these {n} off", it: "Spegni questi {n}" }, sure: { pl: "Na pewno?", en: "Sure?", it: "Confermi?" }, yes: { pl: "Tak", en: "Yes", it: "Sì" }, no: { pl: "Nie", en: "No", it: "No" },
  reset: { pl: "Włącz znowu we wszystkich miejscach ({n})", en: "Turn on again in every place ({n})", it: "Riaccendi in tutti i posti ({n})" }, else: { pl: "Efekty ustawiane gdzie indziej", en: "Effects set elsewhere", it: "Effetti che si regolano altrove" }, set: { pl: "Ustaw", en: "Set it", it: "Regola" }, main: { pl: "Główny przełącznik", en: "Main switch", it: "Interruttore principale" },
} as const;
const PAGE = 24;
type F = { q: string; kind: Kind | "all" | "gl"; theme: string; place: string; state: "all" | "on" | "off" | "some" | "many"; group: "theme" | "place" | "az" | "new" };
const F0: F = { q: "", kind: "all", theme: "all", place: "all", state: "all", group: "theme" };
const plain = (x: string) => x.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "");
type State = { features: Features; plus: VenusPlus; lab: LabSettings; sections: Sections; home: HomeBlock[]; off: PlaceOff };

function Switch({ on, part, busy, label, small, disabled, onClick }: { on: boolean; part?: boolean; busy?: boolean; label: string; small?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy || disabled} onClick={onClick} className={cn("grid shrink-0 place-items-center disabled:opacity-40", small ? "min-h-11 min-w-11" : "min-h-11 min-w-12")}>
      <span className={cn("relative rounded-full transition", small ? "h-5 w-9" : "h-6 w-11", on ? (part ? "bg-[#B08D57]/60" : "bg-[#B08D57]") : "bg-black/15 dark:bg-white/20")}>
        <span className={cn("absolute top-0.5 rounded-full bg-white shadow transition-all", small ? "h-4 w-4" : "h-5 w-5", on ? (small ? "left-[18px]" : "left-[22px]") : "left-0.5")} />
      </span>
    </button>
  );
}

export function InteractiveManager({ initial, only }: { initial: State; /** Only these subjects (Admin › Astro, Num, Matrix & Tarot). */ only?: string[] }) {
  const INTERACTIVE = useMemo(() => (only ? EVERY.filter((x) => only.includes(x.theme)) : EVERY), [only]), THEMES = useMemo(() => (only ? Object.fromEntries(Object.entries(SUBJECTS).filter(([k]) => only.includes(k))) : SUBJECTS), [only]), VIEW = only ? `hov-3d-view-${only.join("-")}` : "hov-3d-view";
  const loc = useLocale(), L = (["pl", "en", "it"].includes(loc) ? loc : "en") as L, toast = useToast();
  const [st, setSt] = useState(initial), [busy, setBusy] = useState<string | null>(null);
  const [f, setF] = useState<F>(F0), [more, setMore] = useState(false), [max, setMax] = useState(PAGE), [ask, setAsk] = useState<null | boolean>(null), [back, setBack] = useState(false);
  const put = (x: Partial<F>) => { setF((o) => ({ ...o, ...x })); setMax(PAGE); setAsk(null); };
  useEffect(() => {
    try { const s = JSON.parse(sessionStorage.getItem(VIEW) ?? "null") as Partial<F> | null; if (s) setF({ ...F0, ...s }); } catch { /* storage blocked */ }
    if (innerWidth >= 768) setMore(true);
    // From the search of the dashboard: #x-pigments opens on that one.
    const go = () => { const h = location.hash.match(/^#x-([\w-]+)$/)?.[1], x = INTERACTIVE.find((i) => i.id === h); if (x) setF({ ...F0, q: x.title[L] }); };
    go(); setBack(true); window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [L, INTERACTIVE, VIEW]);
  useEffect(() => { if (back) try { sessionStorage.setItem(VIEW, JSON.stringify(f)); } catch { /* storage blocked */ } }, [back, f, VIEW]);

  const main = (x: Interactive): boolean => {
    const { set, key } = x.toggle;
    if (set === "none") return true;
    if (set === "feature") return (st.features as Record<string, boolean | undefined>)[key] !== false;
    if (set === "plus") return st.plus.tools[key as keyof VenusPlus["tools"]] !== false;
    if (set === "lab") return st.lab[key as keyof LabSettings] !== false;
    if (set === "section") return st.sections[key as keyof Sections] !== false;
    return st.home.find((b) => b.key === key)?.visible !== false;
  };
  const idAt = (x: Interactive, s: Spot) => offId(x.toggle.set as PlaceSet, x.toggle.key, s.place);
  const here = (x: Interactive, s: Spot) => main(x) && !(splits(x) && st.off.includes(idAt(x, s)));
  const offIn = (x: Interactive) => (splits(x) ? x.spots.filter((s) => st.off.includes(idAt(x, s))).length : 0);
  const stateOf = (x: Interactive): "on" | "off" | "some" => (!main(x) || offIn(x) === x.spots.length && x.spots.length > 0 ? "off" : offIn(x) ? "some" : "on");

  /** Several switches at once, one save for each kind of setting. */
  const save = async (id: string, list: Interactive[], v: boolean, off: PlaceOff) => {
    setBusy(id);
    const next: State = { ...st, off }, by = (s: string) => list.filter((x) => x.toggle.set === s).map((x) => [x.toggle.key, v] as const), jobs: [string, unknown][] = [];
    const fe = by("feature"), pl = by("plus"), la = by("lab"), se = by("section"), ho = by("home");
    if (fe.length) { next.features = { ...st.features, ...Object.fromEntries(fe) } as Features; jobs.push(["features", next.features]); }
    if (pl.length) { next.plus = { ...st.plus, tools: { ...st.plus.tools, ...Object.fromEntries(pl) } }; jobs.push(["venus_plus", next.plus]); }
    if (la.length) { next.lab = { ...st.lab, ...Object.fromEntries(la) } as LabSettings; jobs.push(["lab", next.lab]); }
    if (se.length) { next.sections = { ...st.sections, ...Object.fromEntries(se) } as Sections; jobs.push(["sections", next.sections]); }
    if (ho.length) { next.home = st.home.map((b) => (ho.some(([k]) => k === b.key) ? { ...b, visible: v } : b)); jobs.push(["home_blocks", next.home]); }
    if (off !== st.off) jobs.push(["place_off", off]);
    let error = "";
    for (const [k, x] of jobs) { const r = await setSetting(k, x); if (!r.ok) { error = r.error; break; } }
    if (!error) setSt(next);
    setBusy(null);
    toast(error || T.saved[L], error ? "error" : "ok");
  };
  // Turning the main switch on also turns on the places when all of them were off: otherwise nothing would be seen.
  const flip = (x: Interactive) => { const v = stateOf(x) === "off"; const all = splits(x) && offIn(x) === x.spots.length; void save(x.id, [x], v, v && all ? st.off.filter((o) => !x.spots.some((s) => idAt(x, s) === o)) : st.off); };
  const flipAt = (x: Interactive, s: Spot) => { const id = idAt(x, s); void save(`${x.id}@${s.place}`, [], true, st.off.includes(id) ? st.off.filter((o) => o !== id) : [...st.off, id]); };

  const inPlace = (x: Interactive, p: string) => p === "all" || (p.startsWith("*") ? !!x.all && p === "*site" : false) || x.spots.some((s) => s.place === p || (p === `*${s.group}`));
  const pass = (x: Interactive, skip?: "kind") => {
    if (skip !== "kind" && f.kind !== "all" && !(f.kind === "gl" ? x.gl : x.kinds.includes(f.kind))) return false;
    if ((f.theme !== "all" && x.theme !== f.theme) || !inPlace(x, f.place)) return false;
    if (f.state === "many" ? x.spots.length < 2 : f.state !== "all" && stateOf(x) !== f.state) return false;
    const words = plain(f.q).split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = plain(`${x.title[L]} ${x.what[L]} ${x.title.en} ${x.toggle.key} ${THEMES[x.theme]!.name[L]} ${x.kinds.map((k) => KINDS[k][L]).join(" ")} ${x.spots.map((s) => s.name[L]).join(" ")}`);
    return words.every((w) => hay.includes(w));
  };
  const near = INTERACTIVE.filter((x) => pass(x, "kind")), list = near.filter((x) => pass(x));
  const groups = useMemo(() => {
    const az = (a: Interactive, b: Interactive) => a.title[L].localeCompare(b.title[L], L);
    if (f.group === "az") return [{ id: "az", name: "", items: [...list].sort(az) }];
    if (f.group === "new") return [{ id: "new", name: "", items: [...list].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || az(a, b)) }];
    if (f.group === "place") return [...PLACES.map((p) => ({ id: p.id as string, name: p.name[L], items: list.filter((x) => x.spots.some((s) => s.place === p.id)) })), { id: "*", name: T.allSite[L], items: list.filter((x) => x.all) }].filter((g) => g.items.length && (f.place === "all" || f.place.startsWith("*") || g.id === f.place));
    return Object.entries(THEMES).map(([id, t]) => ({ id, name: t.name[L], items: list.filter((x) => x.theme === id) })).filter((g) => g.items.length);
  }, [f, st, L]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = { all: INTERACTIVE.length, on: INTERACTIVE.filter((x) => stateOf(x) === "on").length, some: INTERACTIVE.filter((x) => stateOf(x) === "some").length, off: INTERACTIVE.filter((x) => stateOf(x) === "off").length, many: INTERACTIVE.filter((x) => x.spots.length > 1).length };
  const nSet = [f.theme !== "all", f.place !== "all", f.state !== "all", f.group !== "theme"].filter(Boolean).length, dirty = JSON.stringify({ ...f, group: "theme" }) !== JSON.stringify(F0);
  const pill = (on: boolean) => cn("min-h-10 rounded-full px-3.5 text-sm whitespace-nowrap transition", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5");
  const n = (x: string, k: number) => x.replace("{n}", String(k));
  const open = (e: React.MouseEvent, to: string) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); leaveAdmin(to); };
  const word = (x: Interactive) => ({ on: T.on[L], off: T.off[L], some: T.some[L] })[stateOf(x)];

  const card = (x: Interactive) => {
    const s = stateOf(x), on = main(x), many = splits(x);
    return (
      <li key={x.id} id={`x-${x.id}`} className="flex flex-col rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-black/60 dark:text-white/60">
              {x.kinds.map((k) => <span key={k} title={k === "3d" && x.gl ? T.gl[L] : undefined} className={cn("rounded-full px-2 py-0.5", k === "3d" ? "bg-[#6E2340]/10 text-[#6E2340] dark:bg-[#C6A15B]/15 dark:text-[#E2C489]" : "bg-black/[0.05] dark:bg-white/10")}>{k === "3d" && x.gl ? T.real[L] : KINDS[k][L]}</span>)}
              {f.group !== "theme" && <span>{THEMES[x.theme]!.name[L]}</span>}
            </p>
            <h3 className="mt-1.5 text-[16px] leading-snug font-medium">{x.title[L]}</h3>
          </div>
          {x.admin ? <a href={`/${L}${x.admin}`} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-[13px] text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]"><Icon name="settings" className="h-4 w-4" />{T.set[L]}</a> : <div className="flex shrink-0 flex-col items-center">
            <Switch on={s !== "off"} part={s === "some"} busy={busy === x.id} label={`${T.main[L]}: ${x.title[L]}`} onClick={() => flip(x)} />
            <span className={cn("-mt-1 text-[12px]", s === "off" ? "text-black/55 dark:text-white/55" : "text-[#7A5C2C] dark:text-[#C6A15B]")}>{word(x)}</span>
          </div>}
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-black/75 dark:text-white/75">{x.what[L]}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-black/60 dark:text-white/60"><b className="font-medium text-black/75 dark:text-white/75">{T.how[L]}:</b> {x.how.map((h) => HOW[h][L]).join(" ")}</p>
        <div className="mt-auto pt-3">
          <div className="rounded-lg bg-black/[0.03] p-3 dark:bg-white/[0.05]">
            <p className="text-[13px] font-medium text-black/75 dark:text-white/75">{T.where[L]}</p>
            {x.all && <p className="mt-1 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{T.everywhere[L]}</p>}
            {x.spots.length > 1 && <p className="mt-0.5 text-[12.5px] leading-relaxed text-black/60 dark:text-white/60">{many ? (on ? n(T.many[L], x.spots.length) : T.offAll[L]) : T.one[L]}</p>}
            <ul className={cn(x.spots.length > 0 && "mt-1 divide-y divide-black/[0.06] dark:divide-white/10")}>
              {x.spots.map((p) => {
                const to = `/${L}${p.href}`;
                return (
                  <li key={p.place} className="flex min-h-11 items-center gap-2">
                    <a href={to} onClick={(e) => open(e, to)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-[14px] hover:text-[#7A5C2C] dark:hover:text-[#C6A15B]" aria-label={`${T.go[L]}: ${p.name[L]}`}><span className="min-w-0 leading-snug">{p.name[L]}</span><Icon name="external" className="h-3.5 w-3.5 shrink-0 opacity-50" /></a>
                    {many && <Switch small on={here(x, p)} busy={busy === `${x.id}@${p.place}`} disabled={!on} label={`${x.title[L]} · ${p.name[L]}`} onClick={() => flipAt(x, p)} />}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </li>
    );
  };
  /** One line, in the list by page: its switch acts only on this page when the thing is in several. */
  const row = (x: Interactive, place: string) => {
    const p = x.spots.find((s) => s.place === place), to = p && `/${L}${p.href}`, many = splits(x), rest = x.spots.length - 1;
    return (
      <li key={x.id} className="flex items-start gap-3 py-2.5">
        <div className="min-w-0 flex-1">
          {to ? <a href={to} onClick={(e) => open(e, to)} className="text-[15px] leading-snug font-medium underline-offset-4 hover:underline">{x.title[L]}</a> : <span className="text-[15px] font-medium">{x.title[L]}</span>}
          <p className="mt-0.5 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{x.what[L]}</p>
          {many && rest > 0 && <button type="button" onClick={() => put({ ...F0, q: x.title[L] })} className="mt-0.5 min-h-9 text-left text-[13px] text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]">+ {rest} · {x.spots.filter((s) => s.place !== place).map((s) => s.name[L]).join(", ")}</button>}
        </div>
        {p && many ? <Switch on={here(x, p)} busy={busy === `${x.id}@${p.place}`} disabled={!main(x)} label={`${x.title[L]} · ${p.name[L]}`} onClick={() => flipAt(x, p)} /> : x.admin ? <a href={`/${L}${x.admin}`} className="min-h-11 shrink-0 text-[13px] leading-[44px] text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]">{T.set[L]}</a> : <Switch on={main(x)} busy={busy === x.id} label={x.title[L]} onClick={() => flip(x)} />}
      </li>
    );
  };
  let left = max;
  const total = groups.reduce((a, g) => a + g.items.length, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {([["all", T.all, count.all], ["off", T.sOff, count.off], ["some", T.some, count.some], ["many", T.sMany, count.many]] as const).map(([k, w, v]) => (
          <button key={k} type="button" aria-pressed={f.state === k} onClick={() => put({ state: k })} className={cn("rounded-xl border p-3 text-left transition sm:p-4", f.state === k ? "border-[#B08D57] bg-[#B08D57]/[0.07]" : "border-black/[0.06] bg-white hover:border-[#B08D57]/60 dark:border-white/10 dark:bg-white/[0.03]")}>
            <span className="block font-display text-3xl leading-none">{v}</span><span className="mt-1.5 block text-[13px] leading-snug text-black/65 dark:text-white/65">{w[L]}</span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" value={f.q} onChange={(e) => put({ q: e.target.value })} placeholder={T.search[L]} aria-label={T.search[L]} className={cn(inputClass, "h-11 min-w-0 flex-1 text-base")} />
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={cn(btnGhost, "h-11 md:hidden", nSet > 0 && "border-[#B08D57]")}>{T.filters[L]}{nSet > 0 ? ` (${nSet})` : ""}</button>
        </div>
        <div className="hov-tabs hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          {([["all", T.all[L]], ["gl", T.real[L]], ...Object.entries(KINDS).map(([k, w]) => [k, w[L]])] as [F["kind"], string][]).map(([k, w]) => (
            <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => put({ kind: k })} className={cn(pill(f.kind === k), k === "gl" && "order-1", k !== "all" && k !== "gl" && k !== "3d" && "order-2")}>{w} <span className="ml-1 font-mono text-[12px] opacity-60">{near.filter((x) => k === "all" || (k === "gl" ? x.gl : x.kinds.includes(k))).length}</span></button>
          ))}
        </div>
        {more && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/10 p-4 text-sm sm:gap-4 xl:grid-cols-4 dark:border-white/10">
            {Object.keys(THEMES).length > 1 && <label className="block"><span className="mb-1.5 block text-black/65 dark:text-white/65">{T.theme[L]}</span><select value={f.theme} onChange={(e) => put({ theme: e.target.value })} className={inputClass}><option value="all">{T.all[L]}</option>{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name[L]}</option>)}</select></label>}
            <label className="block"><span className="mb-1.5 block text-black/65 dark:text-white/65">{T.place[L]}</span><select value={f.place} onChange={(e) => put({ place: e.target.value })} className={inputClass}><option value="all">{T.all[L]}</option>{(["site", "account", "app"] as const).map((g) => <optgroup key={g} label={T[g][L]}><option value={`*${g}`}>{{ site: T.allSite, account: T.allAcc, app: T.allApp }[g][L]}</option>{PLACES.filter((p) => p.group === g && INTERACTIVE.some((x) => x.spots.some((s) => s.place === p.id))).map((p) => <option key={p.id} value={p.id}>{p.name[L]}</option>)}</optgroup>)}</select></label>
            <label className="block"><span className="mb-1.5 block text-black/65 dark:text-white/65">{T.state[L]}</span><select value={f.state} onChange={(e) => put({ state: e.target.value as F["state"] })} className={inputClass}><option value="all">{T.all[L]}</option><option value="on">{T.sOn[L]}</option><option value="off">{T.sOff[L]}</option><option value="some">{T.sSome[L]}</option><option value="many">{T.sMany[L]}</option></select></label>
            <label className="block"><span className="mb-1.5 block text-black/65 dark:text-white/65">{T.group[L]}</span><select value={f.group} onChange={(e) => put({ group: e.target.value as F["group"] })} className={inputClass}><option value="theme">{T.gTheme[L]}</option><option value="place">{T.gPlace[L]}</option><option value="az">{T.gAz[L]}</option><option value="new">{T.gNew[L]}</option></select></label>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-black/65 dark:text-white/65">
          <p role="status">{list.length ? `${list.length} ${(list.length === 1 ? T.thing : T.things)[L]}` : T.none[L]}</p>
          {dirty && <button type="button" onClick={() => put({ ...F0, group: f.group })} className="min-h-10 underline underline-offset-4">{T.clear[L]}</button>}
          {dirty && list.length > 1 && (ask === null
            ? <span className="flex flex-wrap gap-2"><button type="button" onClick={() => setAsk(false)} className={btnGhost}>{n(T.bulkOff[L], list.length)}</button><button type="button" onClick={() => setAsk(true)} className={btnGhost}>{n(T.bulkOn[L], list.length)}</button></span>
            : <span role="alert" className="flex flex-wrap items-center gap-2 text-black dark:text-white"><b className="font-medium">{n(ask ? T.bulkOn[L] : T.bulkOff[L], list.length)}. {T.sure[L]}</b><button type="button" disabled={busy !== null} onClick={() => { void save("bulk", list, ask, st.off).then(() => setAsk(null)); }} className={btnPrimary}>{T.yes[L]}</button><button type="button" onClick={() => setAsk(null)} className={btnGhost}>{T.no[L]}</button></span>)}
          {!only && st.off.length > 0 && <button type="button" disabled={busy !== null} onClick={() => void save("places", [], true, [])} className={btnGhost}>{n(T.reset[L], st.off.length)}</button>}
        </div>
      </div>

      {groups.map((g) => {
        if (left <= 0) return null;
        const items = g.items.slice(0, left);
        left -= items.length;
        return (
          <section key={g.id}>
            {g.name && <h2 className="mb-3 flex items-center gap-2.5 font-display text-2xl leading-tight">{f.group === "theme" && <Icon name={THEMES[g.id]!.icon} className="h-5 w-5 text-[#8A6A33] dark:text-[#C6A15B]" />}{g.name} <span className="font-mono text-[13px] text-black/50 dark:text-white/50">{g.items.length}</span></h2>}
            {f.group === "place" ? <ul className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.06] bg-white px-4 dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">{items.map((x) => row(x, g.id))}</ul> : <ul className="grid gap-3 lg:grid-cols-2">{items.map(card)}</ul>}
          </section>
        );
      })}
      {total > max && <p className="text-center"><button type="button" onClick={() => setMax((m) => m + PAGE)} className={btnGhost}>{T.more[L]} ({total - max})</button></p>}

      {!only && <section className="border-t border-black/10 pt-6 dark:border-white/10">
        <h2 className="font-display text-2xl">{T.else[L]}</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {ELSEWHERE.map((x) => <li key={x.href}><a href={`/${L}${x.href}`} className="flex h-full flex-col rounded-xl border border-black/10 p-4 transition hover:border-[#B08D57] dark:border-white/10"><span className="flex items-center gap-2 font-medium"><Icon name={x.icon} className="h-4 w-4 text-[#8A6A33] dark:text-[#C6A15B]" />{x.name[L]}</span><span className="mt-1.5 text-[13.5px] leading-relaxed text-black/65 dark:text-white/65">{x.what[L]}</span></a></li>)}
        </ul>
      </section>}
    </div>
  );
}
