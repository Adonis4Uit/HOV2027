"use client";
/** K10: the general speech about the person, nine chapters from her Matrix. Two are open, the others come with the pack. */
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { matrixPro } from "@/lib/matrix-pro";
import { usePerson } from "./hooks";

export function PersonSpeech({ date, app, className }: { date: string; app?: boolean; className?: string }) {
  const t = useTranslations("PersonSpeech"), f = useSiteUi().features as Record<string, boolean>, on = f.matrixPack !== false, line = app ? "border-white/15" : "border-hairline";
  const k = useMemo(() => { const m = matrixPro(date); return [m.A, m.E, m.B, m.love, m.money, m.D, m.F, m.G, m.personal]; }, [date]), q = usePerson(on ? k : null);
  if (!on || q.bad || !q.v) return null;
  const list = (title: string, x: string[], icon: "check" | "close") => <div><p className="text-[17px] text-gold">{title}</p><ul className="mt-2.5 space-y-2">{x.map((y) => <li key={y} className="flex gap-3 text-[17px] leading-relaxed"><Icon name={icon} className="mt-1.5 h-4 w-4 shrink-0 opacity-70" />{y}</li>)}</ul></div>;
  const open = q.v.parts.filter((x) => x.t.length), shut = q.v.parts.filter((x) => !x.t.length);
  return (
    <section className={className}>
      <h2 className="font-display text-[clamp(2.2rem,5.6vw,3.8rem)] leading-[1] text-balance">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t("lead")}</p>
      <div className="mt-9">{open.map((x) => (
        <article key={x.k} className={cn("grid gap-x-14 gap-y-3 border-t py-8 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]", line)}>
          <h3><span className="block font-display text-[1.75rem] leading-tight">{t(`k.${x.k as "seen"}`)}</span><span className="mt-1.5 block text-[16.5px] text-gold">{x.n} · {x.name}</span></h3>
          <div className="max-w-2xl space-y-4">{x.t.map((y) => <p key={y} className="text-[18.5px] leading-relaxed">{y}</p>)}{x.light && x.shadow && <div className="grid gap-x-10 gap-y-6 pt-3 sm:grid-cols-2">{list(t("light"), x.light, "check")}{list(t("shadow"), x.shadow, "close")}</div>}</div>
        </article>
      ))}</div>
      {shut.length > 0 && <div className={cn("border-t pt-8", line)}>
        <p className="font-display text-[1.75rem] leading-tight">{t("more", { n: shut.length })}</p>
        <ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">{shut.map((x) => <li key={x.k} className="flex items-center gap-3 text-[17px]"><Icon name="lock" className="h-4 w-4 shrink-0 text-gold" />{t(`k.${x.k as "seen"}`)}</li>)}</ul>
        <Link href={`${app ? "/hovapp/matrix-complete" : "/matrix/complete"}#pack`} className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[17.5px] text-gold underline underline-offset-[6px]">{t("go")}<Icon name="arrow" className="h-4 w-4" /></Link>
      </div>}
    </section>
  );
}
