"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { Link } from "@/i18n/navigation";
import { aspectSlug, type AspectKind, type PairKey } from "@/lib/aspects";
import { BODY, type PlanetSlug } from "@/lib/planets";

type Hit = { kind: AspectKind; orb: number } | null;
/** «Do you have this aspect?»: the birth date against the calculation already used by the natal chart. Nothing is stored. */
export function AspectCheck({ k, a, b, kind, onFound }: { k: PairKey; a: PlanetSlug; b: PlanetSlug; kind: AspectKind; /** In the app: shows the found aspect instead of linking to its page. */ onFound?: (x: AspectKind) => void }) {
  const t = useTranslations("Aspects"), birth = useBirth();
  const [date, setDate] = useState(""), [state, setState] = useState<"" | "busy" | "err" | "ok">(""), [hit, setHit] = useState<Hit>(null);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  useEffect(() => { setState(""); }, [k]);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); if (!date) return; setState("busy"); offerBirth(date);
    try {
      const r = await fetch("/api/natal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date }) });
      if (!r.ok) throw new Error();
      const d = (await r.json()) as { aspects: { a: string; b: string; type: AspectKind; orb: number }[] }, x = d.aspects.find((y) => [y.a, y.b].sort().join() === [BODY[a], BODY[b]].sort().join());
      setHit(x ? { kind: x.type, orb: x.orb } : null); setState("ok");
    } catch { setState("err"); }
  };
  return (
    <form onSubmit={go}>
      <h2 className="font-display text-3xl leading-tight">{t("mine")}</h2>
      <p className="mt-2 text-[15px] leading-relaxed opacity-70">{t("mineHint")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input type="date" required value={date} min="1900-01-01" onChange={(e) => { setDate(e.target.value); setState(""); }} aria-label={t("mine")} className="h-12 min-w-0 flex-1 rounded-xl border border-current/20 bg-transparent px-4 text-[16px] outline-none focus:border-gold" />
        <button type="submit" disabled={state === "busy"} className="h-12 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white hover:bg-[#8f2a5e] disabled:opacity-60">{state === "busy" ? t("checking") : t("check")}</button>
      </div>
      <div aria-live="polite" className="mt-4 text-[17px] leading-relaxed">
        {state === "err" && <p>{t("err")}</p>}
        {state === "ok" && <>
          <p>{!hit ? t("none") : hit.kind === kind ? t("yes", { orb: hit.orb }) : t("other", { asp: t(`a.${hit.kind}.name`) })}</p>
          {hit && hit.kind !== kind && (onFound ? <button type="button" onClick={() => onFound(hit.kind)} className="mt-2 min-h-11 underline underline-offset-4">{t("open")}</button> : <Link href={`/astrology/aspects/${aspectSlug(k, hit.kind)}`} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">{t("open")}</Link>)}
          {(a === "moon" || b === "moon") && <p className="mt-2 text-[13px] opacity-65">{t("moon")}</p>}
        </>}
      </div>
    </form>
  );
}
