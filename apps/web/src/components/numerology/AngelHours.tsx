"use client";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { newRef, useItems } from "@/lib/my-items";
import { arcana } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

/** Mirror hours: the 24 doubles (14:14) and the 13 reversed ones (14:41). */
const pad = (n: number) => String(n).padStart(2, "0");
export const DOUBLES = Array.from({ length: 24 }, (_, h) => `${pad(h)}:${pad(h)}`);
export const REVERSED = Array.from({ length: 24 }, (_, h) => pad(h))
  .map((h) => `${h}:${h[1]}${h[0]}`)
  .filter((x) => Number(x.slice(3)) < 60 && x.slice(0, 2) !== x.slice(3));
const KNOWN = ["000", "111", "222", "333", "444", "555", "666", "777", "888", "999", "1010", "1111", "1212", "1234", "2222"];
const sum = (s: string) => s.replace(/\D/g, "").split("").reduce((a, d) => a + Number(d), 0);

/** Angel numbers and mirror hours, read from the digits and the Major Arcana (texts: messages › Angel). */
export function AngelHours() {
  const t = useTranslations("Angel");
  const tm = useTranslations("MatrixPro");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const td = useTranslations("NumberDiary"), diaryOn = useFeature("numberDiary"), app = usePathname().startsWith("/hovapp"), { items: seen, put } = useItems<{ n: string }>("number"), [noted, setNoted] = useState("");
  const note = async (n: string) => { if (await put(newRef(), { n }, new Date().toISOString())) setNoted(n); };
  const [tab, setTab] = useState<"angel" | "mirror">("angel");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState("1111");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);
  const hm = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : "";
  const isMirror = DOUBLES.includes(hm) || REVERSED.includes(hm);
  const next = useMemo(() => {
    if (!now) return "";
    const all = [...DOUBLES, ...REVERSED].sort();
    return all.find((x) => x > hm) ?? all[0]!;
  }, [now, hm]);

  const read = (raw: string) => {
    const v = raw.trim();
    if (!/^\d{1,2}:\d{2}$/.test(v) && !/^\d{1,6}$/.test(v)) return;
    setShown(v.includes(":") ? `${pad(Number(v.split(":")[0]))}:${v.split(":")[1]}` : v);
  };

  const digits = shown.replace(/\D/g, "");
  const ar = arcana(sum(shown) || 22);
  const hourAr = shown.includes(":") ? arcana(Number(shown.slice(0, 2)) || 22) : null;
  const card = arcanum(ar);

  return (
    <div>
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2rem,5vw,3.4rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      </header>

      <form className="mx-auto mt-8 flex max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); read(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} inputMode="numeric" placeholder={t("search")} aria-label={t("search")} className="h-12 min-w-0 flex-1 border-b border-ink bg-transparent text-lg focus:outline-none" />
        <button type="submit" className="inline-flex h-12 shrink-0 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum"><Icon name="search" className="h-4 w-4" /> {t("go")}</button>
      </form>

      <article className="mx-auto mt-8 max-w-3xl border border-gold/50 bg-gold/5 p-6" aria-live="polite">
        <p className="font-display text-5xl tracking-wide">{shown}</p>
        {KNOWN.includes(digits) && !shown.includes(":") ? (
          <p className="mt-3 text-lg leading-snug">{t(`num.${digits}`)}</p>
        ) : shown.includes(":") && hourAr ? (
          <p className="mt-3 text-[15px] leading-relaxed">{t("mirrorText", { h: shown, a: hourAr, light: tm(`energy.${hourAr}.light`), s: sum(shown), b: ar })}</p>
        ) : (
          <p className="mt-3 text-sm text-muted">{t("composed")}</p>
        )}
        <p className="mt-4 text-[11px] tracking-[0.19em] text-muted uppercase">{t("arcanum")} {ar} · <CardName t={card.full[lang]} /></p>
        <p className="mt-1 text-sm">{tm(`energy.${ar}.light`)} {tm(`energy.${ar}.advice`)}</p>
        <p className="mt-4 text-[11px] tracking-[0.19em] text-muted uppercase">{t("digits")}</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {[...new Set(digits.split(""))].map((d) => <li key={d} className="border border-hairline px-3 py-1.5 text-xs"><b className="font-mono">{d}</b> · {t(`digit.${d}`)}</li>)}
        </ul>
        {diaryOn && <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gold/30 pt-5 text-[16px]">
          <button type="button" disabled={!seen || noted === shown} onClick={() => void note(shown)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#C9A46A] px-6 text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-70"><Icon name={noted === shown ? "check" : "plus"} className="h-4 w-4" />{noted === shown ? td("noted") : td("saw")}</button>
          <Link href={app ? "/hovapp/numbers" : "/numerology/diary"} className="inline-flex min-h-12 items-center gap-2 underline underline-offset-[6px] hover:text-gold">{td("diary")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </div>}
      </article>

      <div className="mx-auto mt-10 flex w-fit gap-1 rounded-full border border-hairline p-1">
        {(["angel", "mirror"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-5 py-2 text-[11px] tracking-[0.2em] uppercase transition", tab === k ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{t(k === "angel" ? "tabAngel" : "tabMirror")}</button>
        ))}
      </div>

      {tab === "angel" ? (
        <ul className="mx-auto mt-6 grid max-w-4xl grid-cols-3 gap-2 sm:grid-cols-5">
          {KNOWN.map((n) => (
            <li key={n}><button type="button" onClick={() => setShown(n)} className={cn("h-14 w-full border font-display text-2xl transition", shown === n ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}>{n}</button></li>
          ))}
        </ul>
      ) : (
        <div className="mx-auto mt-6 max-w-4xl">
          {now && <p className={cn("mb-4 text-center text-sm", isMirror ? "text-gold" : "text-muted")}>{isMirror ? t("now") : t("nextMirror", { time: next })}</p>}
          {([["double", DOUBLES], ["reversed", REVERSED]] as const).map(([k, list]) => (
            <div key={k} className="mb-6">
              <p className="mb-2 text-[11px] tracking-[0.19em] text-muted uppercase">{t(k)}</p>
              <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                {list.map((h) => (
                  <li key={h}><button type="button" onClick={() => setShown(h)} className={cn("h-11 w-full border font-mono text-sm transition", shown === h ? "border-gold bg-gold/10" : h === hm ? "border-gold" : "border-hairline hover:border-gold")}>{h}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="mt-6 text-center text-xs text-muted">{t("disclaimer")}</p>
    </div>
  );
}
