"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { type CapsulePiece, volumeColours, VOLUMES } from "@/lib/venus-looks";
import { type SwatchFx, swatchStyle } from "@/lib/venus-traits";
import { pieceName } from "@/lib/closet-names";
import { Garment } from "./Garment";

type C = { hex: string; name?: string; img?: string; fx?: SwatchFx; hex2?: string };

/** «Your Venus: Taurus» when the birth date is already known: straight to her page. */
export function MyLooks({ label, names, base, looks = "/looks" }: { label: string; names: Record<string, string>; base: string; looks?: string }) {
  const { chart } = useMyChart(), s = chart?.venus.sign;
  return s ? <Link href={`${base}/${s}${looks}`} className="mt-6 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] hover:bg-[#d8b67e]">{label.replace("{sign}", names[s] ?? s)}<Icon name="arrow" className="h-4 w-4" /></Link> : null;
}

/** The same Venus at three volumes: the slider changes the words and how much colour is worn. */
export function Loudness({ colours, words, names, label, app }: { colours: C[]; words: string[]; names: string[]; label: string; app?: boolean }) {
  const [v, setV] = useState<0 | 1 | 2>(1), id = useId(), show = volumeColours(colours, v), calm = ["#F4F0E8", "#1B1A1C"];
  // A whisper: neutrals with a thin line of colour. Normal: half and half. Out loud: the whole palette.
  const bars: { c: C; w: number }[] = v === 0 ? [{ c: { hex: calm[0]! }, w: 5 }, { c: { hex: calm[1]! }, w: 3 }, { c: show[0]!, w: 1.4 }, { c: show[1]!, w: 0.5 }] : v === 1 ? [{ c: show[0]!, w: 4 }, { c: { hex: calm[0]! }, w: 2.4 }, { c: show[1]!, w: 2 }, { c: show[2]!, w: 1.4 }, { c: show[3] ?? show[0]!, w: 0.7 }] : show.map((c, i) => ({ c, w: 3 - i * 0.25 }));
  return (
    <div>
      <div aria-hidden className={cn("flex h-40 overflow-hidden rounded-[24px] border sm:h-56", app ? "border-white/15" : "border-hairline")}>{bars.map((b, i) => <span key={i} className="transition-[flex-grow] duration-700 ease-out motion-reduce:transition-none" style={{ ...swatchStyle(b.c), flexGrow: b.w, flexBasis: 0 }} />)}</div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="range" min={0} max={2} step={1} value={v} onChange={(e) => setV(Number(e.target.value) as 0 | 1 | 2)} aria-valuetext={names[v]} className="mt-6 h-11 w-full cursor-pointer accent-[#C9A46A]" />
      <div className="mt-1 flex justify-between gap-2">{VOLUMES.map((k, i) => <button key={k} type="button" aria-pressed={v === i} onClick={() => setV(i as 0 | 1 | 2)} className={cn("min-h-11 text-[16px] transition-colors", v === i ? "text-gold underline underline-offset-[6px]" : "opacity-70 hover:opacity-100")}>{names[i]}</button>)}</div>
      <p aria-live="polite" className={cn("mt-5 min-h-[3.4em] font-display text-[clamp(1.5rem,4.4vw,2.2rem)] leading-snug", app && "text-[color:var(--app-ink)]")}>{words[v]}.</p>
    </div>
  );
}

const KEY = "hov.capsule.v1";
const read = (): Record<string, string[]> => { try { return (JSON.parse(localStorage.getItem(KEY) ?? "null") as Record<string, string[]> | null) ?? {}; } catch { return {}; } };

/** Twelve pieces of a Venus, «I have it» / «missing»: ticks stay in this browser, what is already in the member's wardrobe is ticked by itself. */
export function Capsule({ sign, pieces, colours, shop, app }: { sign: Sign; pieces: CapsulePiece[]; colours: C[]; shop: boolean; app?: boolean }) {
  const lc = useLocale(), t = useTranslations("VenusLooks"), tc = useTranslations("Closet"), { user } = useAuth(), [mine, setMine] = useState<string[]>([]), [closet, setCloset] = useState<Set<string>>(new Set()), [only, setOnly] = useState(false);
  useEffect(() => setMine(read()[sign] ?? []), [sign]);
  useEffect(() => { if (!user) return; void supabaseBrowser().from("closet_items" as never).select("type").then(({ data }) => setCloset(new Set(((data as unknown as { type: string | null }[] | null) ?? []).map((x) => x.type ?? "")))); }, [user]);
  const has = useMemo(() => new Set(pieces.filter((p) => mine.includes(p.type) || closet.has(p.type)).map((p) => p.type)), [pieces, mine, closet]);
  const flip = (k: string) => setMine((m) => { const next = m.includes(k) ? m.filter((x) => x !== k) : [...m, k]; try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [sign]: next })); } catch { /* storage blocked */ } return next; });
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), line = app ? "border-white/15" : "border-hairline", list = only ? pieces.filter((p) => !has.has(p.type)) : pieces;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><p className="font-display text-3xl text-gold tabular-nums" aria-live="polite">{t("count", { n: has.size })}</p>{has.size > 0 && has.size < 12 && <button type="button" onClick={() => setOnly((x) => !x)} className="min-h-11 text-[16px] underline underline-offset-[6px]">{only ? t("all") : t("only")}</button>}</div>
      <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-current/10"><span className="block h-full rounded-full bg-[#C9A46A] transition-[width] duration-500" style={{ width: `${(has.size / 12) * 100}%` }} /></div>
      {has.size === 12 && <p className="mt-5 font-display text-2xl">{t("done")}</p>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => { const c = colours[p.colour % colours.length]!, yes = has.has(p.type), auto = closet.has(p.type); return (
        <li key={p.type}><button type="button" aria-pressed={yes} disabled={auto} onClick={() => flip(p.type)} className={cn("grid h-full min-h-[88px] w-full grid-cols-[4rem_minmax(0,1fr)_1.75rem] items-center gap-4 rounded-[18px] border p-3 text-left transition-colors", yes ? "border-gold bg-gold/10" : cn(line, "hover:border-gold"))}>
          <span className="grid h-20 w-16 place-items-center rounded-xl bg-[#F4ECDF]"><Garment p={{ id: p.type, kind: p.kind, type: p.type, fabric: p.fabric, ink: c }} className="h-14 w-14" /></span>
          <span className="min-w-0"><span className="block text-[14px] opacity-65">{tc(`kinds.${p.kind}`)}</span><span className="block font-display text-[21px] leading-tight">{cap(pieceName(lc, p.type, tc(`types.${p.type}` as "types.shirt").split(",")[0]!))}</span><span className="mt-0.5 block text-[14.5px] leading-snug opacity-75">{[c.name, tc(`fabrics.${p.fabric}` as "fabrics.silk").split(",")[0]!.toLowerCase()].filter(Boolean).join(", ")}</span><span className={cn("mt-1 block text-[14px]", yes ? "text-gold" : "opacity-60")}>{auto ? t("inCloset") : yes ? t("have") : t("miss")}</span></span>
          <span aria-hidden className={cn("grid h-7 w-7 place-items-center rounded-full border", yes ? "border-gold bg-[#C9A46A] text-[#1A0A14]" : line)}>{yes && <Icon name="check" className="h-4 w-4" />}</span>
        </button></li>
      ); })}</ul>
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-1">{shop && <Link href={`/shop?venus=${sign}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("find")}<Icon name="arrow" className="h-4 w-4" /></Link>}{user && <Link href={app ? "/hovapp/closet" : "/account/closet"} className="inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("closet")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div>
    </div>
  );
}
