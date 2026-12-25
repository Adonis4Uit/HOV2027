"use client";
/** The present of Venus Points as the friend sees it: wrapped, then open, then hers (function point_gift_take). */
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

export type PresentData = { amount: number; note: string | null; status: "open" | "taken" | "back"; from: string | null; mine: boolean | null };
const GOLD = "inline-flex min-h-13 items-center justify-center rounded-full bg-[#C9A46A] px-9 text-center text-[17px] leading-tight text-[#17120F] transition-transform active:scale-95 disabled:opacity-50", GHOST = "inline-flex min-h-13 items-center justify-center rounded-full border border-white/40 px-7 text-center text-[16px] leading-tight text-[#F3E9DD] hover:border-[#E2C58A]";

export function PresentOpen({ code, g, until }: { code: string; g: PresentData; until: string }) {
  const t = useTranslations("PointGift"), { user, loading } = useAuth(), [open, setOpen] = useState(false), [state, setState] = useState<"" | "busy" | "mine" | "gone" | "own" | "err">(""), [now, setNow] = useState(0);
  const here = `/present/${code}`, key = `hov.present.${code}`;
  // Back from signing in: the present is already open.
  useEffect(() => { try { if (sessionStorage.getItem(key)) setOpen(true); } catch { /* storage blocked */ } }, [key]);
  const unwrap = () => { setOpen(true); track("present.open"); try { sessionStorage.setItem(key, "1"); } catch { /* storage blocked */ } };
  const take = async () => {
    setState("busy");
    const { data, error } = await (supabaseBrowser().rpc("point_gift_take" as never, { p_code: code } as never) as unknown as Promise<{ data: { amount: number; credits: number } | null; error: { message: string } | null }>);
    if (error || !data) return setState(/\bown\b/.test(error?.message ?? "") ? "own" : /\bgone\b/.test(error?.message ?? "") ? "gone" : "err");
    setNow(data.credits); setState("mine"); track("present.taken");
  };
  const line = "text-[17px] leading-relaxed text-white/80";
  const who = g.from ? t("p.from", { name: g.from }) : t("p.some");
  if (g.status === "taken" && state !== "mine") return <p className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("p.taken")}</p>;
  if (g.status === "back") return <p className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("p.back")}</p>;
  return (
    <div className="grid justify-items-center gap-7 text-center">
      <h1 className="max-w-2xl font-display text-[clamp(2.4rem,7vw,4.4rem)] leading-[0.98] text-balance">{who}</h1>
      <div className="relative isolate h-72 w-72 max-w-full sm:h-80 sm:w-80">
        <div className={cn("absolute inset-0 flex flex-col items-center justify-center rounded-[36px] border border-[#E2C58A]/60 bg-[radial-gradient(90%_80%_at_50%_10%,#4a1a3a,#1a0d18_75%)] transition-opacity duration-700", open ? "opacity-100 delay-300" : "opacity-0")} aria-hidden={!open}>
          <span className="font-display text-[8rem] leading-none text-[#F0D9A8]">{g.amount}</span><span className="mt-1 text-[18px]">Venus Points</span>
        </div>
        <button type="button" onClick={unwrap} tabIndex={open ? -1 : 0} aria-hidden={open} aria-label={t("p.open")} className={cn("absolute inset-0 z-10 rounded-[36px] bg-[radial-gradient(90%_80%_at_50%_20%,#7a2450,#2c0f22_78%)] shadow-[0_30px_70px_-24px_#000] transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.6,0,.2,1)] motion-reduce:transition-none", open && "pointer-events-none -translate-y-20 -rotate-6 scale-105 opacity-0")}>
          <span aria-hidden className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-[linear-gradient(90deg,#8d6a35,#E2C58A_45%,#9a7238)]" /><span aria-hidden className="absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 bg-[linear-gradient(180deg,#8d6a35,#E2C58A_45%,#9a7238)]" />
          <span className="absolute top-1/2 left-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#7a1f35] shadow-[inset_0_3px_8px_rgb(255_255_255/.25),0_10px_26px_rgb(0_0_0/.55)] motion-safe:animate-pulse"><Icon name="venus" className="h-11 w-11 text-[#F3D9A0]" /></span>
        </button>
      </div>
      {!open ? <button type="button" onClick={unwrap} className={GOLD}>{t("p.open")}</button> : (
        <div className="grid max-w-xl justify-items-center gap-5">
          {g.note && <p className="font-display text-[1.7rem] leading-snug break-words text-[#F0D9A8]">{g.note}</p>}
          {state === "mine" ? <>
            <p role="status" className="flex items-center gap-3 font-display text-[2rem] leading-tight"><Icon name="check" className="h-7 w-7 text-[#E2C58A]" />{t("p.done")}</p><p className={line}>{t("p.now", { n: now })}</p><Link href="/hovapp" className={GOLD}>{t("p.app")}</Link>
          </> : g.mine || state === "own" ? <p className={line}>{t("p.own")}</p> : state === "gone" ? <p role="alert" className={line}>{t("p.taken")}</p> : <>
            <p className={line}>{t("p.what")} {t("p.until", { date: until })}</p>
            {loading ? <span className="h-13" /> : user ? <button type="button" disabled={state === "busy"} onClick={() => void take()} className={GOLD}>{t("p.keep")}</button> : <div className="flex flex-wrap justify-center gap-3"><Link href={`/login?next=${encodeURIComponent(here)}`} className={GOLD}>{t("p.in")}</Link><Link href={`/register?next=${encodeURIComponent(here)}`} className={GHOST}>{t("p.join")}</Link></div>}
            {state === "err" && <p role="alert" className={line}>{t("e.other")}</p>}
          </>}
        </div>
      )}
    </div>
  );
}
