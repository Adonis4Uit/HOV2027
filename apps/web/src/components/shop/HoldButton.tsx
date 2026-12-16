"use client";
import { useNotice } from "@/components/ui/Notices";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { holdPiece, releaseHold } from "@/lib/actions/shop";
import { supabaseBrowser } from "@/lib/supabase/client";

type State = { held: boolean; mine: boolean; until: string | null; signedIn: boolean } | null;

/** Cosmic Hold: "keep it for me" on a 1-of-1 piece, with a live countdown. */
export function HoldButton({ productId, hours }: { productId: string; hours: number }) {
  const t = useTranslations("Hold");
  const [s, setS] = useState<State>(null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [now, setNow] = useState(Date.now());
  const notice = useNotice();

  const load = async () => {
    const sb = supabaseBrowser();
    const [{ data: u }, { data }] = await Promise.all([sb.auth.getUser(), sb.rpc("hold_status", { p_product: productId })]);
    const row = (data as { held: boolean; mine: boolean; expires_at: string }[] | null)?.[0];
    setS({ held: !!row, mine: !!row?.mine, until: row?.expires_at ?? null, signedIn: !!u.user });
  };
  useEffect(() => {
    void load();
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  if (!s) return null;
  const left = s.until ? Math.max(0, new Date(s.until).getTime() - now) : 0;
  const hh = Math.floor(left / 3_600_000);
  const mm = Math.floor((left / 60_000) % 60);
  const box = "mt-3 flex items-center gap-3 border px-4 py-3 text-[11px] tracking-[0.2em] uppercase";

  if (s.held && !s.mine) return <p className={`${box} border-hairline text-muted`}><Icon name="lock" className="h-4 w-4 text-gold" />{t("heldOther", { h: hh, m: mm })}</p>;
  if (s.mine)
    return (
      <div className={`${box} hov-rise justify-between border-gold bg-gold/10`}>
        <span className="flex items-center gap-3"><span className="relative flex h-2.5 w-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-gold/60" /><span className="relative h-2.5 w-2.5 rounded-full bg-gold" /></span>{t("heldMine", { h: hh, m: mm })}</span>
        <button type="button" disabled={pending} onClick={() => start(async () => { await releaseHold(productId); notice("hold_released"); await load(); })} className="text-muted underline-offset-4 hover:underline">{t("release")}</button>
      </div>
    );
  if (!s.signedIn)
    return <Link href="/login" className={`${box} border-hairline hover:border-gold`}><Icon name="star" className="h-4 w-4 text-gold" />{t("signIn", { h: hours })}</Link>;
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => {
          setErr("");
          const r = await holdPiece(productId);
          if (r.ok) notice("hold_on", { h: hours });
          if (!r.ok) setErr(t(`errors.${["held", "hold_limit", "hold_again_later", "hold_off", "unavailable", "already_held"].includes(r.error) ? r.error : "generic"}`));
          await load();
        })}
        className={`${box} group w-full border-hairline transition-colors duration-500 hover:border-gold hover:bg-gold/5`}
      >
        <Icon name="star" className="h-4 w-4 text-gold transition-transform duration-700 group-hover:rotate-[72deg]" />
        {pending ? "…" : t("hold", { h: hours })}
      </button>
      {err && <p role="status" className="mt-2 text-xs text-red-700 dark:text-red-300">{err}</p>}
    </div>
  );
}
