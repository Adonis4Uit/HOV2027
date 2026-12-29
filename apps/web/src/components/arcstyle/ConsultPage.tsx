"use client";
/** /consultations (switch «styleConsult»): the four ways of working on a wardrobe with our stylist, what each includes, and the order. */
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useBorn, Night } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { Price } from "@/components/shop/Price";
import { Link, useRouter } from "@/i18n/navigation";
import { type Consult, CONSULTS, type StyleCfg } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import type { Payment } from "@/lib/settings";
import { track } from "@/lib/track";
import { Shot } from "./ArcStyle";
import { useStyleOrders } from "./hooks";
import { useFive } from "./points";
import { StylePay } from "./StylePay";

const H = "font-display text-[clamp(2.2rem,5.6vw,3.8rem)] leading-[1] text-balance", ICON = { venus: "venus", asc: "ascendant", mc: "star", A: "account", E: "matrix" } as const;
export function ConsultPage({ cfg, payment, app, names }: { cfg: StyleCfg; payment: Payment; app?: boolean; /** Names of the 22 arcana. */ names: string[] }) {
  const t = useTranslations("Consult"), ts = useTranslations("Signs"), b = useBorn(), five = useFive(b.born), o = useStyleOrders(), router = useRouter(), open = CONSULTS.filter((k) => cfg.items[k].on), [k, setK] = useState<Consult>(open[0] ?? "online"), it = cfg.items[k], line = app ? "border-white/15" : "border-hairline", mine = app ? "/hovapp/my-stylist" : "/account/style-consult", here = app ? "/hovapp/stylist" : "/consultations";
  const facts = (x: Consult) => { const i = cfg.items[x]; return [i.hours ? t("hours", { n: i.hours }) : "", i.city && x !== "online" && x !== "look" ? i.city : t("anywhere"), i.days ? t("days", { n: i.days }) : ""].filter(Boolean); };
  const choose = (x: Consult) => { setK(x); track(`consult.${x}`); document.getElementById("order")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const have = o.list.filter((x) => x.kind !== "pack" && x.status === "paid");
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#4a2032" pic="tile.consult">
        {five ? <><p className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.02] text-balance">{t("fiveT")}</p>
          <dl className="mt-8 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">{(["venus", "asc", "mc", "A", "E"] as const).map((x) => <div key={x} className="flex items-start gap-4 border-t border-white/15 py-5"><Icon name={ICON[x]} className="mt-1 h-6 w-6 shrink-0 text-[#E8CB8F]" /><div><dt className="text-[16px] text-white/75">{t(`five.${x}`)}</dt><dd className="mt-0.5 font-display text-[1.6rem] leading-tight">{x === "A" || x === "E" ? `${five[x]} · ${names[five[x] - 1]}` : five[x] ? ts(five[x]!) : t("needTime")}</dd></div></div>)}</dl>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{t("fiveX")}</p></> : undefined}
      </Night>
      {!!have.length && <Link href={mine} className={cn("flex min-h-16 items-center gap-4 rounded-[20px] border border-gold px-6 py-4 text-[17px] transition-colors hover:bg-gold/10")}><Icon name="star" className="h-5 w-5 shrink-0 text-gold" /><span className="flex-1">{t("have", { n: have.length })}</span><Icon name="arrow" className="h-4 w-4" /></Link>}

      <section>
        <h2 className={H}>{t("waysT")}</h2>
        <ul className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2">{open.map((x) => { const p = o.price?.[x]; return (
          <li key={x} className="flex min-w-0 flex-col">
            <Shot src={`/gen/tiles/consult-${x}.jpg`} alt="" sizes="(min-width: 768px) 560px, 92vw" className="aspect-[4/3] w-full rounded-[24px]" />
            <h3 className="mt-6 font-display text-[clamp(1.9rem,4.6vw,2.7rem)] leading-[1.04]">{t(`k.${x}.t`)}</h3>
            <p className="mt-3 text-[17.5px] leading-relaxed">{t(`k.${x}.d`)}</p>
            <ul className="mt-5 space-y-2.5">{(["1", "2", "3"] as const).map((i) => <li key={i} className="flex gap-3 text-[16.5px] leading-snug"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{t(`k.${x}.i${i}`)}</li>)}</ul>
            <p className="mt-5 text-[16px] opacity-75">{facts(x).join(" · ")}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-6"><span className="font-display text-[2rem] leading-none tabular-nums">{p ? p.free ? t("free") : <Price pln={p.pln} eur={p.eur} /> : "…"}</span><button type="button" onClick={() => choose(x)} className="inline-flex min-h-13 items-center gap-3 rounded-full border border-gold px-6 text-[17px] transition-colors hover:bg-gold/15">{t("choose")}<Icon name="arrow" className="h-4 w-4" /></button></div>
          </li>); })}</ul>
      </section>

      <section id="order" className="scroll-mt-28">
        <h2 className={H}>{t("orderT")}</h2>
        <div role="group" aria-label={t("waysT")} className="mt-7 flex flex-wrap gap-2.5">{open.map((x) => <button key={x} type="button" aria-pressed={k === x} onClick={() => setK(x)} className={cn("min-h-12 rounded-full border px-5 text-[16.5px] transition-colors", k === x ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(`k.${x}.t`)}</button>)}</div>
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <StylePay key={k} o={o} kind={k} payment={payment} app={app} here={here} line={line} title={t(`k.${k}.t`)} button={t("order")} onPaid={(x) => router.push(x ? `${mine}?o=${x.id}` : mine)} />
          <ol>{(["1", "2", "3", "4"] as const).map((i) => <li key={i} className={cn("flex gap-5 border-t py-5 text-[17px] leading-relaxed", line)}><span className="font-display text-[1.7rem] leading-none text-gold">{i}</span>{t(i === "4" ? "s.4" : `s.${i}`, { photos: cfg.photos, days: it.days || 5, support: cfg.support })}</li>)}</ol>
        </div>
      </section>

      <section className="grid gap-x-16 gap-y-10 md:grid-cols-2">{(["who", "photos", "move", "shop"] as const).map((x) => <div key={x} className={cn("border-t pt-6", line)}><h3 className="font-display text-[1.7rem] leading-tight">{t(`q.${x}.t`)}</h3><p className="mt-3 text-[17px] leading-relaxed opacity-90">{t(`q.${x}.d`)}</p></div>)}</section>
    </div>
  );
}
