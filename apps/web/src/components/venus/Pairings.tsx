"use client";
// G33 (switch «venusPairings»): one colour she already has, four ways to wear it with her Venus.
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { SWATCHES } from "@/lib/closet";
import { cn } from "@/lib/cn";
import { MAIN, type Main, type Mate, matesOf, outfit, WAYS } from "@/lib/pairings";
import { useMyColours } from "@/lib/my-colours";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, useNames, usePick } from "./rooms";

const NAMES = ["black", "graphite", "grey", "ivory", "cream", "camel", "brown", "burgundy", "red", "orange", "mustard", "olive", "green", "teal", "sky", "navy", "violet", "lilac", "pink", "fuchsia"] as const;
export function Pairings(d: RoomData) {
  const t = useTranslations("Pairings"), [s, pick, mine, ready] = usePick(), n = useNames(), line = lineOf(d.app), kept = useMyColours(), [hex, setHex] = useState<string>("#7a1e2e"), [main, setMain] = useState<Main>("jacket");
  const mates = useMemo(() => matesOf(hex, d.traits[s].colours), [hex, s, d.traits]), own = (kept.items ?? []).map((x) => x.data).filter((x) => !SWATCHES.includes(x.hex.toLowerCase())).slice(0, 10), i = SWATCHES.indexOf(hex), called = i >= 0 ? t(`c.${NAMES[i]!}`) : (own.find((x) => x.hex === hex)?.name ?? ""), named = (m: Mate) => m.name ?? t(`n.${(m.k ?? "sand") as "sand"}`);
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} pic="still" />
      <section className={cn("rounded-[26px] border p-6 sm:p-9", line)}>
        <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div><h2 className="font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t("have")}</h2><div role="group" aria-label={t("have")} className="mt-5 flex flex-wrap gap-2.5">{(Object.keys(MAIN) as Main[]).map((k) => <button key={k} type="button" aria-pressed={k === main} onClick={() => setMain(k)} className={cn("min-h-12 rounded-full border px-5 text-[16.5px] transition-colors", k === main ? "border-gold bg-gold/18" : cn(line, "hover:border-gold/60"))}>{t(`m.${k}`)}</button>)}</div></div>
          <div><h2 className="font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t("colour")}</h2>
            <div role="group" aria-label={t("colour")} className="mt-5 grid grid-cols-7 gap-2.5 sm:grid-cols-10">{SWATCHES.map((h, k) => <button key={h} type="button" aria-pressed={h === hex} aria-label={t(`c.${NAMES[k]!}`)} title={t(`c.${NAMES[k]!}`)} onClick={() => setHex(h)} className={cn("aspect-square w-full rounded-full ring-offset-2 ring-offset-transparent transition-shadow", h === hex ? "ring-2 ring-gold" : "ring-1 ring-current/20 hover:ring-gold/70")} style={{ background: h }} />)}</div>
            {!!own.length && <div className="mt-5"><p className="text-[16px] opacity-75">{t("drawer")}</p><div className="mt-2.5 flex flex-wrap gap-2.5">{own.map((x) => <button key={x.hex} type="button" aria-pressed={x.hex === hex} aria-label={x.name} title={x.name} onClick={() => setHex(x.hex)} className={cn("h-11 w-11 rounded-full transition-shadow", x.hex === hex ? "ring-2 ring-gold" : "ring-1 ring-current/20")} style={{ background: x.hex }} />)}</div></div>}
          </div>
        </div>
      </section>
      <div aria-live="polite"><h2 className={cn(H2, "first-letter:uppercase")}>{t("for", { piece: t(`m.${main}`).toLowerCase(), colour: called, sign: d.signsIn[s] })}</h2>
        <div className="mt-9 grid gap-x-10 gap-y-14 md:grid-cols-2">{WAYS.map((w) => { const set = outfit(main, hex, w, mates[w]), inks = [{ hex, name: called }, { hex: mates[w][0].hex, name: named(mates[w][0]) }, { hex: mates[w][1].hex, name: named(mates[w][1]) }]; return (
          <article key={w}>
            <div className="rounded-[22px] bg-[#F4ECDF] px-4 pt-7 pb-6 text-[#2A1A20] sm:px-7"><span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" />
              <ul className="grid grid-cols-3 gap-2 sm:gap-4">{set.map((p, k) => <li key={p.id} className="min-w-0 text-center"><span aria-hidden className="mx-auto block h-4 w-px bg-[#a87d3c]" /><Garment p={p} className="mx-auto aspect-square w-full max-w-28" /><span className="mt-2 block text-[15px] leading-tight">{n.name(p)}</span><span className="mt-1.5 flex items-center justify-center gap-1.5 text-[14.5px] leading-tight text-[#2A1A20]/75"><span aria-hidden className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15" style={{ background: inks[k]!.hex }} />{inks[k]!.name}</span></li>)}</ul></div>
            <h3 className="mt-5 font-display text-[1.7rem] leading-tight">{t(`w.${w}.t`)}</h3><p className="mt-2 text-[17.5px] leading-relaxed">{t(`w.${w}.x`)}</p>
          </article>); })}</div>
      </div>
      <section className={cn("grid gap-4 border-y py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("ruleT")}</h2><div className="max-w-2xl text-[18px] leading-relaxed"><p>{t("rule")}</p>{d.shop && <Link href={`/shop?venus=${s}`} className="mt-4 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("shop", { sign: d.signsIn[s] })}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></section>
    </div>
  );
}
