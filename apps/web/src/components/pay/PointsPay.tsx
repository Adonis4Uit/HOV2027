"use client";
/** Venus Points for something that is waiting to be paid: a live table, a written reading, the book (N96). Draws nothing when the rule of payment says «money only». */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useState } from "react";
import { usePayRule } from "@/components/ui/SiteUi";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pointsCost } from "@/lib/pay-rule";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

/** The points somebody has; null while it is not known. */
export function usePoints(uid?: string) {
  const [n, setN] = useState<number | null>(null);
  const load = useCallback(async () => { if (!uid) return; const { data } = await supabaseBrowser().from("app_profiles").select("credits").eq("id", uid).maybeSingle(); setN(Number((data as { credits?: number } | null)?.credits ?? 0)); }, [uid]);
  useEffect(() => { void load(); }, [load]);
  return [n, load] as const;
}

export function PointsPay({ kind, id, pln, cost: fixed, item, uid, dark, onPaid, to, className }: { kind: "live" | "reading" | "book" | "style"; id: string; /** The price in złoty, when the points are not already known. */ pln?: number; cost?: number; /** Which own price in points applies (astral, matrix…). */ item?: string; uid?: string; dark?: boolean; /** Otherwise the page is read again. */ onPaid?: () => void; to?: string; className?: string }) {
  const t = useTranslations("Pay"), rule = usePayRule(), cost = fixed ?? pointsCost(rule, kind, pln ?? 0, item), [have, load] = usePoints(uid), [ok, setOk] = useState(false), [st, setSt] = useState<"" | "wait" | "consent" | "few" | "bad">(""), cid = useId(), router = useRouter();
  if (!cost || !uid) return null;
  const few = have !== null && have < cost;
  const pay = async () => {
    if (!ok) return setSt("consent"); setSt("wait"); track(`pay.points.${kind}`);
    const { data, error } = await supabaseBrowser().rpc("pay_points" as never, { p_kind: kind, p_id: id, p_consent: true } as never), r = data as { ok?: boolean; need?: string } | null;
    if (error || !r) return setSt("bad"); if (!r.ok) { setSt(r.need === "credits" ? "few" : "bad"); void load(); return; }
    setSt(""); if (onPaid) onPaid(); else if (to) router.push(to); else router.refresh();
  };
  return (
    <div className={cn("rounded-[20px] border p-5 sm:p-6", dark ? "border-white/25 bg-white/5" : "border-hairline", className)}>
      <p className="font-display text-[1.45rem] leading-tight">{t("points", { n: cost })}</p>
      <p className="mt-1 text-[16px] opacity-80">{have === null ? t("reading") : t("have", { n: have })}</p>
      {few ? <p className="mt-4 text-[16.5px] leading-relaxed">{t("few", { n: cost - have! })} {<Link href="/hovapp/me" className="underline underline-offset-4 hover:text-gold">{t("more")}</Link>}</p> : <>
        <label htmlFor={cid} className="mt-4 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input id={cid} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setSt(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{t(kind === "live" ? "consentLive" : "consent")}</label>
        <button type="button" disabled={st === "wait" || have === null} onClick={() => void pay()} className={cn("mt-4 inline-flex min-h-13 items-center justify-center rounded-full border px-7 text-[16.5px] transition-colors disabled:opacity-50", dark ? "border-[#E3C27E] text-[#F0D59B] hover:bg-[#E3C27E]/15" : "border-ink hover:bg-ink hover:text-bone")}>{t(st === "wait" ? "paying" : "payPoints")}</button>
      </>}
      {(st === "consent" || st === "few" || st === "bad") && <p role="alert" className="mt-3 text-[16px] text-gold">{t(st === "few" ? "fewNow" : `e.${st}`)}</p>}
    </div>
  );
}
