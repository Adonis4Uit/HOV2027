"use client";
// Idea 36: every circle of the club brings a present (a code of the member's own and Venus Points). A new one waits wrapped; a tap opens it.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

export type ClubGift = { tier: number; code: string | null; percent: number; points: number; ends_at: string | null; fresh: boolean; used: boolean; live: boolean };

/** null = the presents are off (or the database does not know them yet): then nothing is shown or promised. */
export function useClubGifts(): ClubGift[] | null {
  const on = useFeature("clubGifts"), { user } = useAuth(), uid = user?.id, [list, setList] = useState<ClubGift[] | null>(null);
  useEffect(() => {
    if (!on || !uid) return setList(null);
    let live = true;
    void supabaseBrowser().rpc("club_mine" as never).then(({ data, error }) => { if (live) setList(error || !Array.isArray(data) ? null : (data as unknown as ClubGift[])); });
    return () => { live = false; };
  }, [on, uid]);
  return list;
}

export function ClubGifts({ gifts }: { gifts: ClubGift[] | null }) {
  const t = useTranslations("Lab.club"), locale = useLocale(), [open, setOpen] = useState<number[]>([]), [copied, setCopied] = useState("");
  const shown = (gifts ?? []).filter((g) => g.percent > 0 || g.points > 0);
  if (!shown.length) return null;
  const unwrap = (tier: number) => {
    const next = [...open, tier]; setOpen(next);
    // Seen once all the new ones are open, so a present left wrapped waits for the next visit.
    if (shown.every((g) => !g.fresh || next.includes(g.tier))) void supabaseBrowser().rpc("club_mine" as never, { p_seen: true } as never);
  };
  const copy = (c: string) => void navigator.clipboard?.writeText(c).then(() => { setCopied(c); window.setTimeout(() => setCopied(""), 2400); });
  return (
    <section id="gifts" className="scroll-mt-32">
      <h3 className="font-display text-[clamp(1.7rem,3.2vw,2.4rem)] leading-tight">{t("gifts.title")}</h3>
      <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-muted">{t("gifts.lead")}</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {shown.map((g) => {
          const wrapped = g.fresh && !open.includes(g.tier), off = g.used || !g.live;
          return (
            <li key={g.tier} className="relative isolate min-h-64 overflow-hidden rounded-[24px] border border-gold/50 bg-surface p-5">
              <p className="flex items-center justify-between gap-2 text-[15px]"><span>{t(`tier.${g.tier}.name` as "tier.1.name")}</span>{g.fresh && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[13px] text-white">{t("gifts.new")}</span>}</p>
              {g.code && g.percent > 0 && (
                <div className={cn("mt-4", off && "opacity-55")}>
                  <p className="font-display text-[26px] leading-none">{t("gifts.code", { p: g.percent })}</p>
                  <p className="mt-3 rounded-xl border border-dashed border-gold px-3 py-2.5 text-center font-mono text-[17px] tracking-wide select-all">{g.code}</p>
                  {off ? <p className="mt-3 text-[15px] text-muted">{t(g.used ? "gifts.used" : "gifts.over")}</p>
                    : <button type="button" onClick={() => copy(g.code!)} className="mt-1 inline-flex min-h-11 items-center gap-2 text-[15px] text-gold underline decoration-current/60 underline-offset-[6px]">{copied === g.code && <Icon name="check" className="h-4 w-4" />}<span aria-live="polite">{t(copied === g.code ? "gifts.copied" : "gifts.copy")}</span></button>}
                  {!off && g.ends_at && <p className="mt-2 text-[14px] leading-snug text-muted">{t("gifts.until", { date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(g.ends_at)) })}</p>}
                </div>
              )}
              {g.points > 0 && <p className="mt-4 text-[15px] leading-snug">{t("gifts.points", { n: g.points })}</p>}
              {g.fresh && (
                <button type="button" onClick={() => unwrap(g.tier)} tabIndex={wrapped ? 0 : -1} aria-hidden={!wrapped} className={cn("absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[radial-gradient(90%_80%_at_50%_20%,#5b1f47,#170b16_75%)] text-[#F3ECE0] transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.6,0,.2,1)] motion-reduce:transition-none", !wrapped && "pointer-events-none -translate-y-full opacity-0")}>
                  <span aria-hidden className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 bg-[linear-gradient(90deg,#8d6a35,#E2C58A_45%,#9a7238)] opacity-80" /><span aria-hidden className="absolute inset-x-0 top-[42%] h-7 -translate-y-1/2 bg-[linear-gradient(180deg,#8d6a35,#E2C58A_45%,#9a7238)] opacity-80" />
                  <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#7a1f35] shadow-[inset_0_2px_6px_rgb(255_255_255/.25),0_8px_20px_rgb(0_0_0/.5)] motion-safe:animate-pulse"><Icon name="gift" className="h-7 w-7 text-[#F3D9A0]" /></span>
                  <span className="relative rounded-full bg-[#170b16]/85 px-5 py-2.5 text-[16px]">{t("gifts.open")}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
