"use client";
/** The style of one arcanum (N103): the general look, colours and cloths, what to wear and what to avoid, ten occasions, make-up and hair, ten pieces, light and shadow. */
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { ArcOut } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";

const H = "font-display text-[clamp(2.1rem,5.2vw,3.4rem)] leading-[1.02] text-balance";
/** A packshot on its own pale ground. */
export function Shot({ src, alt = "", sizes, className, eager }: { src: string; alt?: string; sizes: string; className?: string; eager?: boolean }) {
  const [bad, setBad] = useState<string | null>(null);
  return <span className={cn("relative block overflow-hidden rounded-[18px] bg-[#EFE8DE]", className)}>{bad === src ? <Icon name="matrix" className="absolute top-1/2 left-1/2 h-10 w-10 -translate-1/2 text-[#B08D57]/60" /> : <Image src={src} alt={alt} fill sizes={sizes} priority={eager} onError={() => setBad(src)} className="object-cover" />}</span>;
}
function Shut({ children, app, className }: { children: React.ReactNode; app?: boolean; className?: string }) {
  return <a href="#pack" className={cn("flex h-full min-h-28 w-full flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed p-4 text-center text-[16px] leading-snug transition-colors hover:border-gold", app ? "border-white/25" : "border-ink/25", className)}><Icon name="lock" className="h-5 w-5 text-gold" />{children}</a>;
}

export function ArcStyle({ d, app, head = true, kicker, level = 1 }: { d: ArcOut; app?: boolean; /** Draw the opening (picture, name, idea). */ head?: boolean; /** Why this number: «How people see you». */ kicker?: string; level?: 1 | 2 }) {
  const t = useTranslations("ArcStyle"), [o, setO] = useState(0), cur = d.occ[o]!, line = app ? "border-white/15" : "border-hairline", Title = level === 1 ? "h1" : "h2", locked = d.occ.some((x) => !x.img) || d.top.some((x) => !x.img);
  return (
    <div className="space-y-16 md:space-y-24">
      {head && (
        <section className="grid items-center gap-9 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:gap-16">
          <Shot src={d.look} alt={t("lookOf", { name: d.name })} sizes="(min-width: 1024px) 540px, 92vw" eager={level === 1} className="aspect-[4/5] w-full rounded-[26px]" />
          <div className="min-w-0">
            {kicker && <p className="mb-3 text-[17px] text-gold">{kicker}</p>}
            <Title className="font-display text-[clamp(2.7rem,7.6vw,5.4rem)] leading-[0.94] text-balance"><span className="tabular-nums">{d.n}</span> · {d.name}</Title>
            <p className="mt-4 text-[19px] text-gold">{d.words}</p>
            <p className="mt-5 max-w-xl text-[19px] leading-relaxed">{d.line}</p>
            <ul className="mt-9 grid grid-cols-6 gap-1.5 sm:gap-2.5" aria-label={t("palette")}>{d.palette.map((c) => <li key={c.hex + c.name} className="min-w-0"><span className="block h-24 rounded-[12px] ring-1 ring-black/10 ring-inset sm:h-32" style={{ background: c.hex }} /><span className="mt-2 block text-[13.5px] leading-tight [hyphens:auto] sm:text-[15px]">{c.name}</span></li>)}</ul>
          </div>
        </section>
      )}

      <section className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div><h2 className={H}>{t("madeOf")}</h2>
          <dl className="mt-7">{d.matter.map((x) => <div key={x.k} className={cn("grid gap-x-8 gap-y-1 border-t py-4 sm:grid-cols-[9rem_minmax(0,1fr)]", line)}><dt className="text-[16.5px] text-gold">{t(`m.${x.k}`)}</dt><dd className="text-[17.5px] leading-relaxed">{x.t}</dd></div>)}</dl></div>
        <Shot src={d.board} alt={t("boardOf", { name: d.name })} sizes="(min-width: 1024px) 460px, 92vw" className="aspect-[4/5] w-full lg:sticky lg:top-28 lg:self-start" />
      </section>

      <section className="grid gap-12 md:grid-cols-2 md:gap-16">{(["yes", "no"] as const).map((k) => (
        <div key={k}><h2 className={H}>{t(k)}</h2><ul className="mt-6">{d[k].map((x) => <li key={x} className={cn("flex gap-4 border-t py-4 text-[17.5px] leading-snug", line)}><Icon name={k === "yes" ? "check" : "close"} className={cn("mt-0.5 h-5 w-5 shrink-0", k === "yes" ? "text-gold" : "opacity-60")} />{x}</li>)}</ul></div>
      ))}</section>

      <section id="occasions" className="scroll-mt-28">
        <h2 className={H}>{t("occT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("occX")}</p>
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-14">
          <div key={o} className="hov-two-in">{cur.img ? <Shot src={cur.img} alt={`${t(`o.${cur.k}`)}: ${cur.t}`} sizes="(min-width: 1024px) 560px, 92vw" className="aspect-[4/5] w-full rounded-[24px]" /> : <Shut app={app} className="aspect-[4/5] rounded-[24px]"><span className="font-display text-[1.7rem]">{t(`o.${cur.k}`)}</span>{t("inPack")}</Shut>}
            {cur.t && <p className="mt-5 text-[17.5px] leading-relaxed lg:hidden">{cur.t}</p>}</div>
          <div className="min-w-0">
            <div role="tablist" aria-label={t("occT")} className="grid grid-cols-2 gap-x-6">{d.occ.map((x, i) => <button key={x.k} type="button" role="tab" aria-selected={i === o} onClick={() => { setO(i); track("arcstyle.occ"); }} className={cn("flex min-h-14 items-center gap-3 border-t text-left text-[17px] leading-tight transition-colors sm:text-[19px]", line, i === o ? "text-gold" : "hover:text-gold")}><span className={cn("h-2 w-2 shrink-0 rounded-full", i === o ? "bg-gold" : "bg-current opacity-20")} />{t(`o.${x.k}`)}{!x.img && <Icon name="lock" className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" />}</button>)}</div>
            {cur.t && <p key={o} className="hov-two-in mt-8 text-[18.5px] leading-relaxed max-lg:hidden">{cur.t}</p>}
          </div>
        </div>
      </section>

      <section>
        <h2 className={H}>{t("faceT")}</h2>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{d.faces.map((x) => <li key={x.k} className="min-w-0">{x.img ? <Shot src={x.img} alt={t(`f.${x.k}`)} sizes="(min-width: 1024px) 280px, 45vw" className="aspect-[4/5] w-full" /> : <div className="aspect-[4/5]"><Shut app={app}>{t("inPack")}</Shut></div>}<p className="mt-3 text-[16.5px]">{t(`f.${x.k}`)}</p></li>)}</ul>
        <dl className="mt-8 grid gap-x-16 md:grid-cols-2"><div className={cn("border-t py-5", line)}><dt className="text-[16.5px] text-gold">{t("makeup")}</dt><dd className="mt-1.5 text-[17.5px] leading-relaxed">{d.makeup}</dd></div><div className={cn("border-t py-5", line)}><dt className="text-[16.5px] text-gold">{t("hair")}</dt><dd className="mt-1.5 text-[17.5px] leading-relaxed">{d.hair || t("inPack")}</dd></div></dl>
      </section>

      <section>
        <h2 className={H}>{t("topT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("topX")}</p>
        <ol className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5">{d.top.map((x, i) => <li key={i} className="min-w-0">{x.img ? <><Shot src={x.img} alt={x.t} sizes="(min-width: 1024px) 230px, 45vw" className="aspect-[5/7] w-full" /><p className="mt-3 flex gap-2.5 text-[16.5px] leading-snug"><span className="font-display text-[1.2rem] leading-none text-gold tabular-nums">{i + 1}</span>{x.t}</p></> : <div className="aspect-[5/7]"><Shut app={app}>{t("piece", { n: i + 1 })}</Shut></div>}</li>)}</ol>
        <Link href={`/shop?col=${d.palette.slice(0, 3).map((c) => c.hex.slice(1).toLowerCase()).join(",")}`} className="mt-9 inline-flex min-h-12 items-center gap-3 text-[17px] underline decoration-gold underline-offset-[7px]">{t("shop")}<Icon name="arrow" className="h-4 w-4" /></Link>
      </section>

      <section className="grid gap-10 md:grid-cols-2 md:gap-16">{(["plus", "minus"] as const).map((k) => <div key={k} className={cn("border-t pt-6", k === "plus" ? "border-gold" : line)}><h2 className="font-display text-[2rem] leading-tight">{t(k)}</h2><p className="mt-3 text-[18px] leading-relaxed">{d[k]}</p></div>)}</section>
      {locked && head && level === 1 && <p className="text-[16.5px] opacity-80">{t("lockedNote")}</p>}
    </div>
  );
}
