"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { Gated, appSignIn } from "../Gate";

type Twin = { name: string; sun: string | null; moon: string | null; since: string };

/** Venus twins: members who share your Venus sign and chose to be seen (first name and signs only). */
export function VenusTwin() {
  const t = useTranslations("Extras.twin");
  const tSign = useTranslations("Signs");
  const on = useFeature("venusTwin");
  const { user, profile } = useAuth();
  const [me, setMe] = useState<boolean | null>(null);
  const [count, setCount] = useState(0);
  const [list, setList] = useState<Twin[]>([]);
  const load = useCallback(async () => {
    if (!user) return;
    const sb = supabaseBrowser();
    const [p, c, l] = await Promise.all([sb.from("profiles").select("venus_twin").eq("id", user.id).single(), sb.rpc("venus_twin_count"), sb.rpc("venus_twins")]);
    setMe(!!p.data?.venus_twin);
    setCount(Number(c.data ?? 0));
    setList((l.data as Twin[]) ?? []);
  }, [user]);
  useEffect(() => void load(), [load]);
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!user)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("signIn")}</p>
        <Link href={appSignIn("/hovapp/twin", "register")} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("signInBtn")}</Link>
      </div>
    );
  const venus = profile?.venus_sign as string | null;
  if (!venus) return <p className="rounded-3xl border border-white/10 p-6 text-center text-sm opacity-80">{t("noVenus")} <Link href="/hovapp/me" className="underline">{t("addBirth")}</Link></p>;
  const toggle = async () => {
    const v = !me;
    setMe(v);
    await supabaseBrowser().from("profiles").update({ venus_twin: v }).eq("id", user.id);
    if (v) track("venusTwin");
    await load();
  };
  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-white/10 bg-[radial-gradient(100%_100%_at_50%_0%,rgba(242,210,139,.18),transparent_60%)] p-6 text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("yourVenus")}</p>
        <p className="mt-2 font-display text-4xl">♀ {tSign(venus)}</p>
        <p className="mt-3 text-sm opacity-80">{t("count", { n: count })}</p>
        <button type="button" onClick={() => void toggle()} disabled={me === null} className={cn("mt-5 inline-flex min-h-12 items-center justify-center rounded-full px-6 text-center text-[11px] leading-snug tracking-[0.14em] uppercase", me ? "border border-white/20" : "bg-[color:var(--app-gold)] text-[color:var(--app-bg)]")}>{me ? t("hide") : t("show")}</button>
        <p className="mt-3 text-xs leading-relaxed opacity-60">{t("privacy")}</p>
      </section>
      <Gated kind="venusTwin" teaser={<ul className="space-y-2">{["A", "B", "C"].map((x) => <li key={x} className="h-14 rounded-2xl bg-white/10" />)}</ul>}>
        {!me ? (
          <p className="text-center text-sm opacity-75">{t("needShow")}</p>
        ) : list.length === 0 ? (
          <p className="text-center text-sm opacity-75">{t("empty")}</p>
        ) : (
          <ul className="space-y-2">
            {list.map((x, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl border border-white/10 p-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--app-gold)]/20 font-display text-lg">{(x.name || "?").slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight">{x.name || t("someone")}</span>
                  <span className="block text-xs opacity-70">{x.sun ? `☉ ${tSign(x.sun)}` : ""}{x.moon ? ` · ☽ ${tSign(x.moon)}` : ""}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Gated>
    </div>
  );
}
