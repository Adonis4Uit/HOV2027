import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type SheetLink = "num" | "numC" | "mat" | "matC" | "tarC" | "sky" | "skyC";
const TO: Record<SheetLink, [string, string]> = { num: ["/numerology", "/hovapp/oracle#numbers"], numC: ["/numerology/couture", "/hovapp/numbers-couture"], mat: ["/matrix", "/hovapp/oracle#matrix"], matC: ["/matrix/couture", "/hovapp/matrix-couture"], tarC: ["/tarot/couture", "/hovapp/couture"], sky: ["/astrology/chart", "/hovapp/chart"], skyC: ["/astrology/chart/couture", "/hovapp/chart-couture"] };
const TONE: Record<SheetLink, string> = { num: "bg-[#14212b]", mat: "bg-[#21101c]", numC: "bg-[#4a1735]", matC: "bg-[#5a1c40]", tarC: "bg-[#6b2a4b]", sky: "bg-[#141a35]", skyC: "bg-[#54203a]" };

/** Medallions are round, cards tall. */
const round = (k: SheetLink) => k.startsWith("num") || k.startsWith("sky");

/** The other readings of the same family, at the end of the pages of numbers, Matrix and chart. `img`: a picture for each door (medallion or card). */
export function SheetLinks({ list, img = {}, app }: { list: SheetLink[]; img?: Partial<Record<SheetLink, string | null | undefined>>; app?: boolean }) {
  const t = useTranslations("SheetRoom.links");
  if (!list.length) return null;
  return (
    <ul className={cn("grid gap-5", list.length > 1 && "sm:grid-cols-2", list.length > 2 && !app && "lg:grid-cols-3")}>
      {list.map((k) => (
        <li key={k}><Link href={TO[k][app ? 1 : 0]} className={cn("group grid h-full items-center gap-6 rounded-[26px] p-5 text-[#F9EDE2] transition-transform duration-500 hover:-translate-y-1 sm:p-6", img[k] && "grid-cols-[84px_minmax(0,1fr)]", TONE[k])}>
          {img[k] && <span className={cn("relative block w-full", round(k) ? "aspect-square" : "aspect-[2/3]")}><Image src={img[k]!} alt="" fill sizes="84px" className={round(k) ? "object-contain" : "rounded-[7px] object-cover"} /></span>}
          <span className="min-w-0"><span className="block font-display text-[clamp(1.55rem,3.6vw,2.1rem)] leading-[1.05]">{t(`${k}.t`)}</span><span className="mt-2.5 block text-[16.5px] leading-relaxed opacity-85">{t(`${k}.d`)}</span></span>
        </Link></li>
      ))}
    </ul>
  );
}
