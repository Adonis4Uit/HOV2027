"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";
import { CATEGORIES, ERAS, SIZES, type Category, type Era, type Product } from "@/lib/catalog";
import { cn } from "@/lib/cn";

export type Filters = { cat: Category | null; era: Era | null; venus: Sign | null; size: string | null; sort: "new" | "asc" | "desc" };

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
  initial,
  signs,
  signsIn,
  labels,
  editorial,
}: {
  products: Product[];
  prices: Record<string, string>;
  initial: Filters;
  signs: Record<Sign, string>;
  signsIn: Record<Sign, string>;
  labels: ProductCardLabels;
  editorial: { image: StaticImageData; quote: string; caption: string };
}) {
  const t = useTranslations("Shop");
  const [f, setF] = useState<Filters>(initial);
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams();
    if (f.cat) q.set("cat", f.cat);
    if (f.era) q.set("era", f.era);
    if (f.venus) q.set("venus", f.venus);
    if (f.size) q.set("size", f.size);
    if (f.sort !== "new") q.set("sort", f.sort);
    const qs = q.toString();
    history.replaceState(null, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
  }, [f]);

  const list = useMemo(() => {
    const r = products.filter(
      (p) =>
        (!f.cat || p.category === f.cat) &&
        (!f.era || p.era === f.era) &&
        (!f.venus || p.venus.includes(f.venus)) &&
        (!f.size || p.size === f.size),
    );
    if (f.sort === "asc") r.sort((a, b) => a.price - b.price);
    else if (f.sort === "desc") r.sort((a, b) => b.price - a.price);
    else r.sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
    return r;
  }, [products, f]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((prev) => ({ ...prev, [k]: prev[k] === v ? (k === "sort" ? "new" : null) : v }));
  const active = [f.era, f.venus, f.size].filter(Boolean).length + (f.sort !== "new" ? 1 : 0);
  const clear = () => setF({ cat: null, era: null, venus: null, size: null, sort: "new" });

  return (
    <div>
      {/* Sticky bar: categories always at hand, the rest in a panel. */}
      <div className="sticky top-[var(--hov-header-h)] z-30 border-y border-hairline bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-6 py-3">
          <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 [scrollbar-width:none]" data-lenis-prevent>
            <Chip active={!f.cat} onClick={() => setF((p) => ({ ...p, cat: null }))}>{t("all")}</Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c} active={f.cat === c} onClick={() => set("cat", c)}>
                {t(`categories.${c}`)}
              </Chip>
            ))}
          </div>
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
            <span className="hidden sm:inline">{t("filters")}</span>
            {active > 0 && <span className="font-mono text-gold">{active}</span>}
          </button>
        </div>

        <div className={cn("grid transition-[grid-template-rows] duration-700 ease-[var(--hov-ease)]", panel ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="overflow-hidden">
            <div className="mx-auto grid max-w-[1440px] gap-8 border-t border-hairline px-6 py-8 md:grid-cols-12">
              <fieldset className="md:col-span-7">
                <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("venus")}</legend>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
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
                      <span className="text-[10px] tracking-[0.12em] uppercase">{signs[s]}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-8 md:col-span-4 md:col-start-9">
                <fieldset>
                  <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("era")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {ERAS.map((e) => (
                      <Chip key={e} active={f.era === e} onClick={() => set("era", e)}>{e}</Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("size")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {SIZES.map((s) => (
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
                  </div>
                </fieldset>
              </div>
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

      <div className="mx-auto max-w-[1440px] px-6 pt-10">
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase" aria-live="polite">
          {t("results", { n: list.length })}
          {f.venus && <span className="text-gold"> · {labels.forVenus.replace("{sign}", signsIn[f.venus])}</span>}
        </p>

        {list.length === 0 ? (
          <div className="flex flex-col items-start gap-6 py-24">
            <p className="max-w-md font-display text-3xl italic">{t("empty")}</p>
            <button type="button" onClick={clear} className="border-b border-gold pb-1 text-[11px] tracking-[0.28em] uppercase">
              {t("clear")}
            </button>
          </div>
        ) : (
          <div key={JSON.stringify(f)} className="mt-8 grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p, i) => (
              <div key={p.slug} className={cn("contents")}>
                <ProductCard product={p} price={prices[p.slug] ?? ""} signsIn={signsIn} labels={labels} priority={i < 4} className="hov-rise" />
                {/* An editorial pause after the first row, like a page turned in a magazine. */}
                {i === 3 && list.length > 6 && (
                  <figure className="col-span-2 row-span-1 grid overflow-hidden bg-[#0C0B0D] text-[#EDE6DA] md:col-span-3 md:grid-cols-2 lg:col-span-4" data-reveal>
                    <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[420px]">
                      <Image src={editorial.image} alt="" fill placeholder="blur" sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" data-parallax="0.06" />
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
