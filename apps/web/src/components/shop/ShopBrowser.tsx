"use client";
import { useBag } from "@/components/bag/BagProvider";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { atEnd } from "@/components/layout/ScrollHints";
import { ArrowStrip } from "@/components/ui/ArrowStrip";
import { ELEMENT_OF, SIGNS, type Element, type Sign } from "@hov/astro/zodiac";
import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";
import { Link } from "@/i18n/navigation";
import { ERAS, OCCASIONS, SIZES, type Occasion, type Product } from "@/lib/catalog";
import { DrawerFilter } from "@/components/mine/DrawerFilter";
import { isNear } from "@/lib/my-colours";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { fabricOf } from "@/lib/fabrics";
import { pieceKeys } from "@/lib/piece-words";
import { isSentence, type Part, readSentence, sizeSame } from "@/lib/sentence";
import { useFeature } from "@/components/ui/SiteUi";
import { SentenceBar } from "./SentenceBar";

export type Filters = { occ?: Occasion | null; cat: string | null; era: string | null; venus: Sign | null; size: string | null; sort: "new" | "asc" | "desc" | "old" | "young" | "mine"; q: string; min: number | null; max: number | null; isNew: boolean; sale?: boolean; element?: Element | null; signed?: boolean; /** Colours of her drawer (C34), without the hash. */ cols?: string[] };
export const EMPTY_FILTERS: Filters = { cat: null, era: null, venus: null, size: null, sort: "new", q: "", min: null, max: null, isNew: false, sale: false, occ: null, cols: [] };
/** The words of the address that choose something: with one of these the shop opens on what was found. */
const KEYS = ["q", "cat", "era", "venus", "size", "sort", "min", "max", "col", "new", "sale", "signed", "occ", "el"];

/** A piece with a real maker (a fashion house or a designer), not «unknown» or an empty field. */
const isSigned = (m: string | null | undefined) => !!m && m.trim().length > 1 && !/^(—|-|n\/?a|brak|unknown|sconosciut[oa]|nieznan[ay]|bez metki|no label|senza etichetta)$/i.test(m.trim());

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-10 shrink-0 items-center gap-2 border px-4 text-[11px] tracking-[0.2em] uppercase transition-colors duration-300",
        active ? "border-ink bg-ink text-bg" : "border-hairline hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

/** Boutique grid with filters kept in the address, so a link like /shop?venus=leo opens filtered. */
export function ShopBrowser({
  products,
  prices,
  was = {},
  initial,
  signs,
  signsIn,
  labels,
  editorial,
  categories,
  signedChip = true,
}: {
  products: Product[];
  prices: Record<string, string>;
  was?: Record<string, string>;
  initial: Filters;
  signs: Record<Sign, string>;
  signsIn: Record<Sign, string>;
  labels: ProductCardLabels;
  editorial: { image: StaticImageData | string; quote: string; caption: string };
  categories: { slug: string; label: string; count: number }[];
  /** Venus Plus › «Signed pieces only». */
  signedChip?: boolean;
}) {
  const t = useTranslations("Shop"), td = useTranslations("ColourDrawer"), { currency, priceOf, eurRate } = useBag(), talk = useFeature("sentenceSearch");
  const { profile } = useAuth();
  const myVenus = (profile?.venus_sign ?? null) as Sign | null;
  const [f, setRaw] = useState<Filters>(initial), [land, setLand] = useState(false), box = useRef<HTMLDivElement>(null), go = useRef(0);
  const [panel, setPanel] = useState(false);
  /** A choice (not a typed letter): the page goes to what was found, if it is not already well in sight. */
  const setF = (up: (p: Filters) => Filters, far = false) => { go.current = far ? 2 : Math.max(go.current, 1); setRaw(up); };
  const see = (far: boolean) => {
    const el = box.current?.querySelector<HTMLElement>("[data-results]"); if (!el) return;
    const y = el.getBoundingClientRect().top, top = parseFloat(getComputedStyle(el).scrollMarginTop) || 150;
    if (Math.abs(y - top) < 12 || (y >= top - 12 && y < innerHeight * (far ? 0.3 : 0.62))) return;
    window.scrollTo({ top: Math.max(0, scrollY + y - top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // The page is cached, so the filters in the address (?venus=leo&cat=coats…) are read here, once.
  const [ready, setReady] = useState(false);
  const read = (base?: Filters) => {
    const q = new URLSearchParams(location.search);
    const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);
    const get = (k: string) => q.get(k) ?? undefined;
    setLand(KEYS.some((k) => q.has(k)));
    setRaw((now) => { const cur = base ?? now; return {
      ...cur,
      cat: categories.some((c) => c.slug === get("cat")) ? get("cat")! : cur.cat,
      era: products.some((p) => p.era === get("era")) ? get("era")! : cur.era,
      venus: (SIGNS as readonly string[]).includes(get("venus") ?? "") ? (get("venus") as Sign) : cur.venus,
      size: products.some((p) => p.size === get("size")) ? get("size")! : cur.size,
      sort: (["asc", "desc", "old", "young", "mine"] as const).find((x) => x === get("sort")) ?? cur.sort,
      q: (get("q") ?? cur.q).slice(0, 120),
      min: num(q.get("min")) ?? cur.min,
      max: num(q.get("max")) ?? cur.max,
      cols: (q.get("col") ?? "").split(",").filter((c) => /^[0-9a-f]{6}$/i.test(c)).slice(0, 12),
      isNew: q.get("new") === "1" || cur.isNew,
      sale: q.get("sale") === "1" || cur.sale,
      signed: q.get("signed") === "1" || cur.signed,
      occ: OCCASIONS.find((o) => o === q.get("occ")) ?? cur.occ ?? null,
      element: (["fire", "earth", "air", "water"] as const).find((e) => e === q.get("el")) ?? cur.element ?? null,
    }; });
  };
  const mine = useRef("");
  useEffect(() => {
    read(); setReady(true);
    // Already in the shop, a link or the search of the header asks for something else: the address is read again, and the page goes there.
    const again = () => { if (location.search === mine.current) return; go.current = 2; setPanel(false); read(EMPTY_FILTERS); };
    window.addEventListener("hov:address", again);
    return () => window.removeEventListener("hov:address", again);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    if (f.cat) q.set("cat", f.cat);
    if (f.era) q.set("era", f.era);
    if (f.venus) q.set("venus", f.venus);
    if (f.size) q.set("size", f.size);
    if (f.sort !== "new") q.set("sort", f.sort);
    if (f.q) q.set("q", f.q);
    if (f.min != null) q.set("min", String(f.min));
    if (f.max != null) q.set("max", String(f.max));
    if (f.cols?.length) q.set("col", f.cols.join(","));
    if (f.isNew) q.set("new", "1");
    if (f.sale) q.set("sale", "1");
    if (f.signed) q.set("signed", "1");
    if (f.element) q.set("el", f.element);
    if (f.occ) q.set("occ", f.occ);
    const qs = q.toString();
    mine.current = qs ? `?${qs}` : "";
    history.replaceState(null, "", location.pathname + mine.current);
  }, [f, ready]);

  // The panel of the filters covers the pieces while it is open: they are shown when it closes.
  useEffect(() => { if (!go.current || panel) return; const far = go.current > 1, id = window.setTimeout(() => { go.current = 0; see(far); }, 60); return () => window.clearTimeout(id); }, [f, panel]);

  /** What was understood of a sentence (nothing for a single word: that stays a normal search). */
  const said = useMemo(() => { const x = readSentence(f.q); return talk && isSentence(f.q, x.parts) ? x : null; }, [f.q, talk]);
  const { list, near } = useMemo(() => {
    const hit = said ? null : finder(f.q);
    const all = products.filter(
      (p) =>
        (!f.cat || p.category === f.cat) &&
        (!f.era || p.era === f.era) &&
        (!f.venus || p.venus.includes(f.venus)) &&
        (!f.element || p.venus.some((s) => ELEMENT_OF[s] === f.element)) &&
        (!f.size || p.size === f.size) &&
        (!f.occ || p.occasions?.includes(f.occ)) &&
        (!f.cols?.length || f.cols.some((c) => isNear(`#${c}`, p.color))) &&
        (!f.isNew || p.isNew) &&
        (!f.sale || p.onSale) &&
        (!f.signed || isSigned(p.maker)) &&
        (f.min == null || p.price >= f.min) &&
        (f.max == null || p.price <= f.max) &&
        (!hit || hit(pieceKeys(p, categories.find((c) => c.slug === p.category)?.label, signs))),
    );
    // A sentence: first the pieces that have everything; if there are none, those that have most of it.
    let r = all, near = false;
    if (said) {
      const money = (x: Part) => (x.money === "EUR" || (!x.money && currency === "EUR") ? Number(x.v) * eurRate : Number(x.v)), more = finder(said.rest), words = (p: Product) => pieceKeys(p, categories.find((c) => c.slug === p.category)?.label, signs);
      const has = (p: Product, x: Part) => { switch (x.k) {
        case "kind": return p.category === x.v; case "colour": return isNear(x.v, p.color); case "fabric": return fabricOf(p.fabric) === x.v; case "occ": return !!p.occasions?.includes(x.v as Occasion);
        case "size": return sizeSame(p.size, x.v); case "max": return p.price <= money(x) * 1.005; case "min": return p.price >= money(x) * 0.995; case "sale": return !!p.onSale; case "fresh": return !!p.isNew; } };
      const score = all.map((p) => ({ p, s: said.parts.filter((x) => has(p, x)).length, w: !more || more(words(p)) }));
      const full = score.filter((x) => x.s === said.parts.length), exact = full.filter((x) => x.w);
      if (exact.length) r = exact.map((x) => x.p);
      else { near = true; const best = Math.max(0, ...score.map((x) => x.s)), min = Math.max(1, Math.ceil(said.parts.length / 2)); r = best < min ? [] : score.filter((x) => x.s >= min).sort((a, b) => b.s - a.s || Number(b.w) - Number(a.w)).slice(0, 12).map((x) => x.p); }
    }
    if (near) return { list: r, near };
    if (f.sort === "asc") r.sort((a, b) => a.price - b.price);
    else if (f.sort === "desc") r.sort((a, b) => b.price - a.price);
    else if (f.sort === "old") r.sort((a, b) => (a.year || 9999) - (b.year || 9999));
    else if (f.sort === "young") r.sort((a, b) => (b.year || 0) - (a.year || 0));
    else if (f.sort === "mine" && myVenus) {
      const rank = (p: Product) => (p.venus[0] === myVenus ? 0 : p.venus.includes(myVenus) ? 1 : 2);
      r.sort((a, b) => rank(a) - rank(b) || Number(!!b.isNew) - Number(!!a.isNew));
    }
    else r.sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
    return { list: r, near };
  }, [products, f, myVenus, categories, signs, said, currency, eurRate]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((prev) => ({ ...prev, [k]: prev[k] === v ? (k === "sort" ? "new" : null) : v }));
  const active = [f.era, f.venus, f.size, f.q, f.isNew, f.occ, f.cols?.length].filter(Boolean).length + (f.sort !== "new" ? 1 : 0) + (f.min != null || f.max != null ? 1 : 0);
  const clear = () => setF(() => EMPTY_FILTERS);
  const eras = ERAS.filter((e) => products.some((p) => p.era === e));
  const sizes = [...new Set([...SIZES.filter((s) => products.some((p) => p.size === s)), ...products.map((p) => p.size).filter(Boolean)])];
  const top = Math.max(0, ...products.map((p) => p.price));
  const bands = [500, 1000, 2000, 3500].filter((b) => b < top);

  return (
    <div>
      {/* Sticky bar: categories always at hand, the rest in a panel. */}
      <div className="sticky top-[var(--hov-header-h)] z-30 border-y border-hairline bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 hov-x py-3">
          <ArrowStrip wrap="flex-1" className="-mx-1 flex gap-2 overflow-x-auto scroll-smooth px-1 [scrollbar-width:none]">
            <Chip active={!f.cat} onClick={() => setF((p) => ({ ...p, cat: null }))}>{t("all")}</Chip>
            {myVenus && products.some((p) => p.venus.includes(myVenus)) && (
              <Chip active={f.venus === myVenus} onClick={() => setF((p) => ({ ...p, venus: p.venus === myVenus ? null : myVenus }))}>
                <Icon name={ZODIAC_ICONS[myVenus]} className="h-3.5 w-3.5 text-gold" /> {t("forMyVenus")}
              </Chip>
            )}
            {products.some((p) => p.onSale) && (
              <button type="button" onClick={() => setF((p) => ({ ...p, sale: !p.sale }))} aria-pressed={!!f.sale} className={cn("hov-sale-chip relative flex h-10 shrink-0 items-center gap-2 overflow-hidden px-4 text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors", f.sale ? "bg-plum text-white" : "bg-plum/10 text-plum dark:bg-gold/15 dark:text-gold")}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" /> {t("sale")} <span className="font-mono text-[11px] opacity-60">{products.filter((p) => p.onSale).length}</span>
              </button>
            )}
            {/* Occasions: only those that some piece really has. */}
            {OCCASIONS.filter((o) => products.some((p) => p.occasions?.includes(o))).map((o) => <Chip key={o} active={f.occ === o} onClick={() => setF((p) => ({ ...p, occ: p.occ === o ? null : o }))}>{t(`occasions.${o}`)}</Chip>)}
            {signedChip && products.some((p) => isSigned(p.maker)) && (
              <Chip active={!!f.signed} onClick={() => setF((p) => ({ ...p, signed: !p.signed }))}>✦ {t("signed")}</Chip>
            )}
            {categories.map((c) => (
              <Chip key={c.slug} active={f.cat === c.slug} onClick={() => set("cat", c.slug)}>
                {c.label} <span className="font-mono text-[11px] opacity-50">{c.count}</span>
              </Chip>
            ))}
          </ArrowStrip>
          {!!f.cols?.length && (
            <button type="button" onClick={() => setF((p) => ({ ...p, cols: [] }))} className="flex h-10 shrink-0 items-center gap-1.5 border border-gold bg-gold/10 px-3" aria-label={td("clear")}>
              {f.cols.slice(0, 3).map((c) => <span key={c} aria-hidden className="h-4 w-4 rounded-full border border-current/25" style={{ background: `#${c}` }} />)} <span aria-hidden className="ml-1 text-muted">×</span>
            </button>
          )}
          {f.venus && (
            <button type="button" onClick={() => setF((p) => ({ ...p, venus: null }))} className="hidden h-10 shrink-0 items-center gap-2 border border-gold bg-gold/10 px-3 text-[11px] tracking-[0.16em] uppercase sm:flex" aria-label={t("all")}>
              <Icon name={ZODIAC_ICONS[f.venus]} className="h-4 w-4 text-gold" /> {signs[f.venus]} <span aria-hidden className="text-muted">×</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPanel((o) => !o)}
            aria-expanded={panel}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 border px-4 text-[11px] tracking-[0.2em] uppercase transition-colors",
              panel || active ? "border-ink" : "border-hairline hover:border-ink",
            )}
          >
            <Icon name="filter" className="h-4 w-4" />
            <span className="hidden min-[400px]:inline">{t("filters")}</span>
            {active > 0 && <span className="font-mono text-gold">{active}</span>}
          </button>
        </div>

        <div className={cn("grid transition-[grid-template-rows] duration-700 ease-[var(--hov-ease)]", panel ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="overflow-hidden">
            <div className="mx-auto grid max-w-[1440px] gap-8 border-t border-hairline hov-x py-8 md:grid-cols-12">
              <div className="grid gap-6 md:col-span-12 md:grid-cols-12">
                <label className="relative self-start md:col-span-5">
                  <Icon name="search" className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input value={f.q} onChange={(e) => { go.current = 1; setRaw((p) => ({ ...p, q: e.target.value })); }} placeholder={t("searchPh")} className="h-11 w-full border-b border-hairline bg-transparent pl-7 text-[15px] placeholder:text-muted focus:border-ink focus:outline-none" />
                </label>
                <fieldset className="md:col-span-5">
                  <legend className="mb-3 text-[11px] tracking-[0.28em] text-muted uppercase">{t("price")} · {currency === "EUR" ? "€" : "zł"}</legend>
                  <div className="flex flex-wrap gap-2">
                    {bands.map((b, i) => {
                      const lo = i === 0 ? null : bands[i - 1]!;
                      return (
                        <Chip key={b} active={f.min === lo && f.max === b} onClick={() => setF((p) => (p.min === lo && p.max === b ? { ...p, min: null, max: null } : { ...p, min: lo, max: b }))}>
                          {lo ? `${priceOf(lo)}–${priceOf(b)}` : `≤ ${priceOf(b)}`}
                        </Chip>
                      );
                    })}
                    {bands.length > 0 && (
                      <Chip active={f.min === bands.at(-1)! && f.max == null} onClick={() => setF((p) => (p.min === bands.at(-1)! && p.max == null ? { ...p, min: null } : { ...p, min: bands.at(-1)!, max: null }))}>
                        {priceOf(bands.at(-1)!)}+
                      </Chip>
                    )}
                  </div>
                </fieldset>
                <div className="flex items-end md:col-span-2">
                  <Chip active={f.isNew} onClick={() => setF((p) => ({ ...p, isNew: !p.isNew }))}><Icon name="star" className="h-3.5 w-3.5" /> {t("onlyNew")}</Chip>
                </div>
              </div>
              <fieldset className="md:col-span-7">
                <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("venus")}</legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {SIGNS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => set("venus", s)}
                      aria-pressed={f.venus === s}
                      className={cn(
                        "flex flex-col items-center gap-2 border py-3 transition-colors",
                        f.venus === s ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:border-ink hover:text-ink",
                      )}
                    >
                      <Icon name={ZODIAC_ICONS[s]} className="h-6 w-6" />
                      <span className="text-[11px] tracking-[0.10em] uppercase">{signs[s]}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-8 md:col-span-4 md:col-start-9">
                <fieldset>
                  <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("era")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {eras.map((e) => (
                      <Chip key={e} active={f.era === e} onClick={() => set("era", e)}>{e}</Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("size")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {sizes.map((s) => (
                      <Chip key={s} active={f.size === s} onClick={() => set("size", s)}>{s}</Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("sort")}</legend>
                  <div className="flex flex-wrap gap-2">
                    <Chip active={f.sort === "new"} onClick={() => setF((p) => ({ ...p, sort: "new" }))}>{t("sortNew")}</Chip>
                    <Chip active={f.sort === "asc"} onClick={() => setF((p) => ({ ...p, sort: "asc" }))}>{t("sortAsc")}</Chip>
                    <Chip active={f.sort === "desc"} onClick={() => setF((p) => ({ ...p, sort: "desc" }))}>{t("sortDesc")}</Chip>
                    <Chip active={f.sort === "old"} onClick={() => setF((p) => ({ ...p, sort: "old" }))}>{t("sortOld")}</Chip>
                    <Chip active={f.sort === "young"} onClick={() => setF((p) => ({ ...p, sort: "young" }))}>{t("sortYoung")}</Chip>
                    {myVenus && <Chip active={f.sort === "mine"} onClick={() => setF((p) => ({ ...p, sort: "mine" }))}>✦ {t("sortMine")}</Chip>}
                  </div>
                </fieldset>
              </div>
              <DrawerFilter value={f.cols ?? []} onChange={(cols) => setF((p) => ({ ...p, cols }))} />
              <div className="flex items-center justify-between gap-4 md:col-span-12">
                <button type="button" onClick={clear} className="text-[11px] tracking-[0.24em] text-muted uppercase underline-offset-4 hover:text-ink hover:underline">
                  {t("clear")}
                </button>
                <button type="button" onClick={() => setPanel(false)} className="h-11 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase">
                  {t("close")} · {list.length}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ZodiacStrip value={f.venus} onPick={(v) => setF((p) => ({ ...p, venus: v }))} names={signs} allLabel={t("all")} label={t("venus")} />
      {/* Phones: the label above, the four elements on one row of their own, smaller than the signs. */}
      <div className="mx-auto mt-3 flex max-w-[1440px] flex-wrap items-center gap-x-2 gap-y-2 hov-x">
        <span className="mr-1 basis-full text-[11px] tracking-[0.22em] text-muted uppercase sm:basis-auto">{t("elements")}</span>
        <div className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:gap-2">
          {(["fire", "earth", "air", "water"] as const).map((e) => (
            <button key={e} type="button" aria-pressed={f.element === e} onClick={() => setF((p) => ({ ...p, element: p.element === e ? null : e }))} className={cn("inline-flex h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1 text-[10px] tracking-[0.08em] whitespace-nowrap uppercase transition-all sm:h-8 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3 sm:text-[11px] sm:tracking-[0.16em]", f.element === e ? "border-gold bg-gold/15 text-ink" : "border-hairline text-muted hover:border-ink hover:text-ink")}>
              <Icon name={e} className="h-3 w-3 shrink-0 text-gold sm:h-3.5 sm:w-3.5" /> <span className="max-w-full min-w-0 truncate">{t(`element.${e}` as "element.fire")}</span>
            </button>
          ))}
        </div>
      </div>
      <div ref={box} className="mx-auto max-w-[1440px] hov-x pt-10">
        {talk && <div className="-mt-8 mb-9"><SentenceBar q={f.q} setQ={(q, typing) => (typing ? setRaw : (up: (p: Filters) => Filters) => setF(up, !!q))((p) => ({ ...p, q }))} onEnter={() => window.setTimeout(() => see(true), 250)} parts={said?.parts ?? []} near={near} n={list.length} /></div>}
        <p data-results data-land={land ? "" : undefined} className="scroll-mt-[calc(var(--hov-header-h)+88px)] text-[15px] text-muted" aria-live="polite">
          {t("results", { n: list.length })}
          {f.venus && <span className="text-gold"> · {labels.forVenus.replace("{sign}", signsIn[f.venus])}</span>}
        </p>

        {myVenus && f.sort !== "mine" && !f.venus && !f.q && (() => {
          const n = products.filter((p) => p.venus.includes(myVenus) && !p.sold).length;
          return n > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-gold/40 bg-gold/[0.06] px-5 py-4">
              <p className="flex items-center gap-3 text-sm"><span className="text-gold">✦</span>{t("mineBanner", { n, sign: signsIn[myVenus] })}</p>
              <button type="button" onClick={() => setF((p) => ({ ...p, sort: "mine" }))} className="border-b border-gold pb-0.5 text-[11px] tracking-[0.24em] uppercase">{t("mineShow")}</button>
            </div>
          ) : null;
        })()}
        {!myVenus && !f.q && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-hairline px-5 py-4">
            <p className="text-sm text-muted">{t("mineCta")}</p>
            <Link href="/calculator" className="border-b border-ink pb-0.5 text-[11px] tracking-[0.24em] uppercase">{t("mineCtaBtn")} →</Link>
          </div>
        )}

        {list.length === 0 ? (
          <EmptyBox className="my-12" icon="search" title={t("empty")}>
            <button type="button" onClick={clear} className="inline-flex min-h-12 items-center bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum">{t("clear")}</button>
          </EmptyBox>
        ) : (
          <div key={JSON.stringify(said ? { ...f, q: said.parts.map((x) => x.v).join() } : f)} className="mt-8 grid grid-flow-dense grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p, i) => (
              <div key={p.slug} className={cn("contents")}>
                <ProductCard product={p} price={prices[p.slug] ?? ""} was={was[p.slug]} signsIn={signsIn} labels={labels} priority={i < 4} className="hov-rise" mine={myVenus && p.venus.includes(myVenus) && !p.sold ? { label: t("forYou"), rank: p.venus[0] === myVenus ? 1 : 2 } : null} />
                {/* An editorial pause after the first row, like a page turned in a magazine. */}
                {i === 3 && list.length > 6 && (
                  <figure className="col-span-2 row-span-1 grid overflow-hidden bg-[#0C0B0D] text-[#EDE6DA] md:col-span-3 md:grid-cols-2 lg:col-span-4" data-reveal>
                    <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[420px]">
                      <Image src={editorial.image} alt="" fill placeholder={typeof editorial.image === "string" ? "empty" : "blur"} sizes="(min-width: 768px) 50vw, 100vw" className="scale-[1.18] object-cover" data-parallax="0.06" />
                    </div>
                    <figcaption className="flex flex-col justify-center gap-6 p-8 md:p-14">
                      <Icon name="venus" className="h-8 w-8 text-[#C9A46A]" />
                      <p className="font-display text-[clamp(1.8rem,3vw,2.8rem)] leading-[1.1] italic">{editorial.quote}</p>
                      <p className="text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase">{editorial.caption}</p>
                    </figcaption>
                  </figure>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Under the bar: every Venus sign in a scrolling row, in step with the sign chosen in the filters (or arriving from a sign page). */
function ZodiacStrip({ value, onPick, names, allLabel, label }: { value: Sign | null; onPick: (v: Sign | null) => void; names: Record<Sign, string>; allLabel: string; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const mark = () => {
    const el = row.current;
    if (el) setEdge({ start: el.scrollLeft <= 4, end: atEnd(el) });
  };
  // The chosen sign slides to the middle of the strip (without moving the page).
  useEffect(() => {
    const el = row.current;
    const b = el?.querySelector<HTMLElement>(`[data-sign="${value ?? "all"}"]`);
    if (el && b) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
    const id = setTimeout(mark, 400);
    return () => clearTimeout(id);
  }, [value]);
  const by = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.6, behavior: "smooth" });
  return (
    <div className="mx-auto mt-5 max-w-[1440px] hov-x">
      <p className="mb-2 flex items-center gap-2 text-[11px] tracking-[0.22em] text-muted uppercase"><Icon name="venus" className="h-3.5 w-3.5 text-gold" /> {label}</p>
      <div className="relative">
      {(["prev", "next"] as const).map((k) => (
        <button
          key={k}
          type="button"
          aria-label={k}
          onClick={() => by(k === "next" ? 1 : -1)}
          className={cn(
            "absolute top-[calc(50%-4px)] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-bg shadow-[0_8px_24px_-10px_rgba(0,0,0,.35)] transition-all duration-300 hover:border-gold hover:text-gold md:flex",
            k === "prev" ? "-left-3" : "-right-3",
            (k === "prev" ? edge.start : edge.end) && "pointer-events-none scale-75 opacity-0",
          )}
        >
          <Icon name="arrow" className={cn("h-4 w-4", k === "prev" && "rotate-180")} />
        </button>
      ))}
      <div ref={row} onScroll={mark} className="hov-noscrollbar hov-bleed hov-x flex gap-2 overflow-x-auto scroll-smooth pb-2 md:mx-0 md:px-1" data-lenis-prevent data-no-arrows>
        {([null, ...SIGNS] as (Sign | null)[]).map((s) => {
          const on = value === s;
          return (
            <button
              key={s ?? "all"}
              data-sign={s ?? "all"}
              type="button"
              onClick={() => onPick(s)}
              aria-pressed={on}
              className={cn("group flex shrink-0 items-center gap-2 rounded-full border py-1.5 pr-4 pl-1.5 text-[11px] tracking-[0.13em] uppercase transition-all duration-300", on ? "border-gold bg-ink text-bg shadow-[0_8px_20px_-10px_rgba(201,164,106,.8)]" : "border-hairline text-muted hover:border-ink hover:text-ink")}
            >
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full transition-colors", on ? "bg-gold text-[#0C0B0D]" : "bg-surface text-gold group-hover:bg-gold/15")}>
                {s ? <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" /> : <span className="font-display text-sm leading-none">✦</span>}
              </span>
              {s ? names[s] : allLabel}
            </button>
          );
        })}
      </div>
      </div>
    </div>
  );
}
