import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

type Key = "wardrobe" | "today" | "datenight" | "hunt" | "tradein" | "club" | "certificate";

/**
 * Venus Lab as a strip of tiles to swipe: used at the foot of Extra, Venus and Astrology.
 * Each tile follows its switch in Admin › Venus Lab; shop-related ones vanish with the shop.
 */
export async function LabStrip({ className, more = true }: { className?: string; more?: boolean }) {
  const [tl, s, ui] = await Promise.all([getTranslations("Lab.cards"), getSettings(), getUiMedia()]);
  const lab = s.lab;
  const all: { key: Key; href: string; show: boolean; shop?: boolean }[] = [
    { key: "wardrobe", href: "/wardrobe", show: lab.wheel || lab.tension || lab.decans || lab.scent || lab.palette || lab.sound || lab.light || lab.story },
    { key: "today", href: "/today", show: lab.today },
    { key: "datenight", href: "/date-night", show: lab.datenight },
    { key: "hunt", href: "/hunt", show: lab.hunt && s.shopEnabled, shop: true },
    { key: "tradein", href: "/trade-in", show: lab.tradein && s.shopEnabled, shop: true },
    { key: "club", href: "/account/club", show: lab.club },
    { key: "certificate", href: "/account/certificates", show: lab.certificate },
  ];
  const tiles = all.filter((c) => c.show);
  if (!tiles.length) return null;
  return (
    <section className={cn("relative", className)}>
      <div className="mx-auto flex max-w-[1440px] items-end justify-between gap-6 hov-x">
        <div>
          <p className="text-[11px] tracking-[0.27em] text-gold uppercase">{tl("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.4rem)] leading-[0.98]">{tl("title")}</h2>
        </div>
        {more && <Link href="/extra" className="hidden shrink-0 items-center gap-2 border-b border-current pb-1 text-[11px] tracking-[0.19em] uppercase hover:text-gold sm:inline-flex">{tl("open")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>}
      </div>
      <ul className="hov-noscrollbar mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 hov-x pb-4 sm:gap-4 xl:mx-auto xl:max-w-[1440px]" data-lenis-prevent>
        {tiles.map((c, i) => (
          <li key={c.key} className="w-[72vw] max-w-[300px] shrink-0 snap-start sm:w-[260px]" style={{ animation: `hov-card .7s ${i * 70}ms both` }} {...(c.shop ? { "data-shop-only": "" } : {})}>
            <Link href={c.href} className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[22px] border border-hairline bg-[#120d16] p-5 text-[#F3ECE0] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-[var(--hov-ease)] hover:-translate-y-1">
              {ui[`lab.${c.key}`] && <Image src={ui[`lab.${c.key}`]!} alt="" fill sizes="300px" className="object-cover opacity-75 transition duration-[1.2s] ease-[var(--hov-ease)] group-hover:scale-110 group-hover:opacity-95" />}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0c0910] via-[#0c0910]/45 to-[#0c0910]/10" />
              <span aria-hidden className="absolute inset-0 rounded-[22px] ring-1 ring-inset ring-[#C6A15B]/0 transition duration-500 group-hover:ring-[#C6A15B]/60" />
              <span className="relative flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.16em] text-[#C6A15B]">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 backdrop-blur-sm transition-colors duration-500 group-hover:border-[#C6A15B] group-hover:bg-[#C6A15B] group-hover:text-[#120d16]">
                  <Icon name="arrow" className="h-3.5 w-3.5 -rotate-45 transition-transform duration-500 group-hover:rotate-0" />
                </span>
              </span>
              <span className="relative">
                <span className="block font-display text-[1.7rem] leading-[1.05]">{tl(`${c.key}.title`)}</span>
                <span className="mt-2 block text-[13px] leading-snug text-white/75">{tl(`${c.key}.text`)}</span>
              </span>
            </Link>
          </li>
        ))}
        <li aria-hidden className="w-2 shrink-0" />
      </ul>
    </section>
  );
}
