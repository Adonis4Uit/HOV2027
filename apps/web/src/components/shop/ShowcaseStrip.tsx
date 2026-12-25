"use client";
// D5 (Admin › Venus Lab › The showcase, off at the start): on the chosen day and hour the new pieces come out all together. Until then a quiet band with the countdown.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/home/Countdown";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Next = { at?: string; n?: number };
export function ShowcaseStrip({ className }: { className?: string }) {
  const t = useTranslations("Showcase"), fmt = useFormatter(), router = useRouter(), [x, setX] = useState<Next | null>(null), [out, setOut] = useState(false);
  useEffect(() => { void supabaseBrowser().rpc("showcase_next" as never).then(({ data }) => setX((data as Next | null) ?? null), () => undefined); }, []);
  const at = x?.at ? Date.parse(x.at) : 0;
  useEffect(() => {
    if (!at) return;
    // The database opens the doors within a minute; then the page is read again. A timer longer than 24 days does not exist in browsers.
    const wait = at - Date.now() + 65_000; if (wait > 2_000_000_000) return;
    const id = setTimeout(() => { setOut(true); router.refresh(); }, Math.max(0, wait)); return () => clearTimeout(id);
  }, [at, router]);
  if (!at || !x) return null;
  return (
    <section aria-label={t("title")} className={className}>
      <div className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(100deg,#2a0f20_0%,#5a1a3c_52%,#8a4a34_100%)] px-6 py-8 text-[#F6EDE2] sm:px-10 md:flex md:items-end md:justify-between md:gap-10 md:py-10">
        {/* The curtain: soft folds of light, no pictures of what is coming. */}
        <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.07)_0_1px,transparent_1px_34px,rgba(0,0,0,.18)_52px,transparent_70px)]" />
        <div className="relative min-w-0">
          <h2 className="font-display text-[clamp(1.9rem,4.4vw,3.2rem)] leading-[1]">{out ? t("now") : t("title")}</h2>
          <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-white/85">{out ? t("nowLead") : t("lead", { n: x.n ?? 1, when: fmt.dateTime(new Date(at), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) })}</p>
        </div>
        {!out && <p role="timer" className="relative mt-6 shrink-0 font-display text-[clamp(2.2rem,7vw,3.6rem)] leading-none tabular-nums md:mt-0"><Countdown to={x.at!} className={cn("tabular-nums")} /></p>}
      </div>
    </section>
  );
}
