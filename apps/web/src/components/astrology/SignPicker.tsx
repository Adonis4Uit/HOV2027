import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Twelve sign chips that set ?sign= on the current page (houses). */
export function SignPicker({ base, sign, signs, dark }: { base: string; sign: Sign | null; signs: Record<Sign, string>; dark?: boolean }) {
  return (
    <div className="hov-noscrollbar hov-bleed hov-x flex gap-1.5 overflow-x-auto pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {SIGNS.map((s) => (
        <Link key={s} href={`${base}?sign=${s}`} scroll={false} aria-current={sign === s ? "true" : undefined} className={cn("flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] transition", sign === s ? "border-[#C6A15B] bg-[#C6A15B] text-[#07060A]" : dark ? "border-white/20 text-white/80 hover:border-[#C6A15B]" : "border-hairline hover:border-gold")}>
          <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5" /> {signs[s]}
        </Link>
      ))}
    </div>
  );
}
