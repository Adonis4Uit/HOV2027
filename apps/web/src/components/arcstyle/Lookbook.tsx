"use client";
/* eslint-disable @next/next/no-img-element */
/** The written answer of a consultation: what stays, what changes, the outfits made with her own clothes, what is missing. */
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { StyleOrder } from "@/lib/style-orders";

const H = "font-display text-[clamp(1.9rem,4.6vw,2.8rem)] leading-tight";
export function Lookbook({ o, urls, line }: { o: StyleOrder; urls: Record<string, string>; line: string }) {
  const t = useTranslations("StyleMine.book"), r = o.report, said = o.photos.filter((x) => x.v || x.w), P = ({ children }: { children: string }) => <p className="mt-4 max-w-3xl text-[18px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{children}</p>;
  return (
    <div className="space-y-14">
      {r.intro && <div><h2 className={H}>{t("title")}</h2><P>{r.intro}</P></div>}
      {!!r.looks?.length && <section><h3 className={H}>{t("looks")}</h3><ul className="mt-6 space-y-10">{r.looks.map((x, i) => <li key={i}><div className="hov-scroll-x flex gap-3 overflow-x-auto pb-1">{x.paths.filter((p) => urls[p]).map((p) => <img key={p} src={urls[p]} alt="" loading="lazy" className="h-64 w-auto shrink-0 rounded-[16px] object-cover md:h-80" />)}</div><p className="mt-3 max-w-3xl text-[17.5px] leading-relaxed whitespace-pre-wrap">{x.t}</p></li>)}</ul></section>}
      {(r.keep || r.change) && <section className="grid gap-10 md:grid-cols-2 md:gap-16">{(["keep", "change"] as const).map((k) => r[k] && <div key={k} className={cn("border-t pt-5", k === "keep" ? "border-gold" : line)}><h3 className={H}>{t(k)}</h3><P>{r[k]!}</P></div>)}</section>}
      {!!said.length && <section><h3 className={H}>{t("pieces")}</h3><ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{said.map((x) => <li key={x.path} className="min-w-0">{urls[x.path] && <img src={urls[x.path]} alt={x.note ?? ""} loading="lazy" className="aspect-[3/4] w-full rounded-[16px] object-cover" />}{x.v && <p className="mt-3 flex items-center gap-2 text-[16.5px]"><Icon name={x.v === "yes" ? "check" : x.v === "no" ? "close" : "edit"} className={cn("h-4 w-4 shrink-0", x.v === "yes" && "text-gold")} />{t(`v.${x.v}`)}</p>}{x.w && <p className="mt-1 text-[16px] leading-snug opacity-90">{x.w}</p>}</li>)}</ul></section>}
      {!!r.missing?.length && <section><h3 className={H}>{t("missing")}</h3><ul className="mt-5">{r.missing.map((x, i) => <li key={i} className={cn("flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t py-4 text-[17.5px]", line)}><span className="min-w-0 flex-1 basis-60">{x.t}</span>{x.price && <span className="opacity-75 tabular-nums">{x.price}</span>}{x.url && /^https?:\/\//.test(x.url) && <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-[6px]">{t("see")}</a>}</li>)}</ul></section>}
      {r.close && <P>{r.close}</P>}
    </div>
  );
}
