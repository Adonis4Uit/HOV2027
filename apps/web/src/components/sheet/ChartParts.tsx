import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { ChartPart } from "@/lib/chart-page";
import { cn } from "@/lib/cn";
import { SkyDot } from "./Sky";

/** The pages of the house about one part of the chart each, under the reading (N71). */
export function ChartParts({ list, app }: { list: ChartPart[]; app?: boolean }) {
  const t = useTranslations("SheetRoom.parts"), h = useTranslations("Hub.t");
  if (!list.length) return null;
  return (
    <>
      <h2 className={cn("max-w-3xl font-display leading-[1.02] text-balance", app ? "text-[clamp(1.9rem,6vw,2.8rem)]" : "text-[clamp(2.1rem,5vw,3.6rem)]")}>{t("t")}</h2>
      <p className={cn("max-w-2xl leading-relaxed", app ? "mt-4 text-[17px] opacity-80" : "mt-5 text-[18px] text-muted")}>{t("d")}</p>
      <ul className={cn("mt-8 grid gap-x-12", !app && "sm:grid-cols-2 lg:grid-cols-3")}>
        {list.map((x) => (
          <li key={x.k} className={cn("border-b", app ? "border-white/15" : "border-hairline")}>
            <Link href={x.href} className="group flex h-full min-h-[76px] items-center gap-4 py-4"><SkyDot body={x.body} className="h-11 w-11 text-[23px]" /><span className="min-w-0 flex-1"><span className="block font-display text-[1.4rem] leading-tight">{h(`${x.k}.n`)}</span><span className={cn("mt-1 block text-[15.5px] leading-snug", app ? "opacity-75" : "text-muted")}>{h(`${x.k}.d`)}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-1" /></Link>
          </li>
        ))}
      </ul>
    </>
  );
}
