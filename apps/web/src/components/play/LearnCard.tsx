"use client";
// New idea 23 (23/12): one card of the 78 a day, with a small test of the ones already learned. The list stays on this device, only for who starts.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { pickLang } from "@/lib/tarot";
import { useFullDeck } from "@/components/tarot/useFullDeck";

const KEY = "hov.learn";
type Save = { known: number[]; last: string; streak: number };
/** The order of the 78 cards: a major, then some minor ones, the same for everybody. */
const ORDER = (() => { const maj = Array.from({ length: 22 }, (_, i) => i + 1), min = Array.from({ length: 56 }, (_, i) => 23 + ((i * 15) % 56)), out: number[] = []; let a = 0, b = 0; for (let i = 0; i < 78; i++) out.push(i % 7 % 3 === 0 && a < 22 ? maj[a++]! : b < 56 ? min[b++]! : maj[a++]!); return out; })();
const today = () => new Date().toLocaleDateString("en-CA");
const mix = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };

export function LearnCard() {
  const t = useTranslations("LearnCard");
  const lang = pickLang(useLocale());
  const { arcanum, load } = useFullDeck(lang);
  const [s, setS] = useState<Save | null>(null), [ok, setOk] = useState<boolean | null>(null), [test, setTest] = useState<{ n: number; opts: number[] } | null>(null), [pick, setPick] = useState<number | null>(null), [score, setScore] = useState({ good: 0, all: 0 });
  useEffect(() => { try { setS(JSON.parse(localStorage.getItem(KEY) ?? "null") ?? { known: [], last: "", streak: 0 }); } catch { setS({ known: [], last: "", streak: 0 }); } void load().then(setOk); }, [load]);
  const done = s?.last === today(), card = useMemo(() => (s ? done ? s.known[s.known.length - 1] ?? null : ORDER.find((n) => !s.known.includes(n)) ?? null : null), [s, done]);
  if (!s || ok === null) return <div className="h-[420px] animate-pulse rounded-[22px] bg-ink/5" />;
  if (!ok) return null;
  const keep = (v: Save) => { setS(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
  const learn = () => { if (!card) return; const back = (d: number) => new Date(Date.now() - d * 864e5).toLocaleDateString("en-CA"); /* a day of rest does not break the row */ keep({ known: [...s.known, card], last: today(), streak: s.last === back(1) || s.last === back(2) ? s.streak + 1 : 1 }); };
  const ask = () => { const n = mix(s.known)[0]!, rest = mix(ORDER.filter((x) => x !== n)).slice(0, 2); setPick(null); setTest({ n, opts: mix([n, ...rest]) }); };
  const a = card ? arcanum(card) : null, q = test ? arcanum(test.n) : null, src = (x: typeof a) => (typeof x?.image === "string" ? x.image : x?.image.src);
  return (
    <div className="grid overflow-hidden rounded-[22px] border border-hairline md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
      <div className="grid place-items-center bg-[radial-gradient(75%_65%_at_50%_40%,#4a2b45,#120b18)] p-7">
        {(q ?? a) && <img key={test ? `t${test.n}` : card} {...lightImg(src(q ?? a), 230)} alt={test && pick === null ? t("which") : (q ?? a)!.full[lang]} className="aspect-[2/3] w-[210px] animate-[hov-fade-in_.5s_both] rounded-xl object-cover shadow-[0_26px_50px_-14px_#000] ring-1 ring-[#E8C27A]/60" />}
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1]">{t("title")}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{t("count", { n: s.known.length })}{s.streak > 1 ? ` · ${t("streak", { n: s.streak })}` : ""}</p>
        <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${(s.known.length / 78) * 100}%` }} /></div>
        {test && q ? (
          <div className="mt-6">
            <p className="font-display text-xl">{t("which")}</p>
            <ul className="mt-3 space-y-2">{test.opts.map((n) => { const o = arcanum(n), good = n === test.n; return <li key={n}><button type="button" disabled={pick !== null} onClick={() => { setPick(n); setScore((v) => ({ good: v.good + (good ? 1 : 0), all: v.all + 1 })); }} className={cn("min-h-12 w-full rounded-xl border px-4 py-2 text-left text-[16px] leading-snug transition-colors", pick === null ? "border-hairline hover:border-gold" : good ? "border-emerald-600 bg-emerald-600/10" : n === pick ? "border-red-600 bg-red-600/10" : "border-hairline opacity-60")}>{o.keywords[lang].slice(0, 3).join(" · ")}</button></li>; })}</ul>
            {pick !== null && <p aria-live="polite" className="mt-4 text-[16px]"><b className="font-medium">{pick === test.n ? t("right") : t("wrong")}</b> <CardName t={q.full[lang]} />. {q.style[lang]}</p>}
            <div className="mt-4 flex flex-wrap gap-2">{pick !== null && <button type="button" onClick={ask} className="min-h-12 rounded-full bg-ink px-6 text-[15px] text-bg">{t("again")}</button>}<button type="button" onClick={() => setTest(null)} className="min-h-12 rounded-full border border-hairline px-6 text-[15px]">{t("back")}</button>{score.all > 0 && <span className="self-center text-[15px] text-muted">{score.good} / {score.all}</span>}</div>
          </div>
        ) : a ? (
          <div className="mt-6">
            <p className="text-[14px] text-gold">{done ? t("done") : t("today")}</p>
            <p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
            <p className="mt-1 text-[15px] text-muted">{a.keywords[lang].join(" · ")}</p>
            <p className="mt-3 max-w-xl text-[16px] leading-relaxed">{a.style[lang]}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {!done && <button type="button" onClick={learn} className="min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg">{t("know")}</button>}
              {s.known.length >= 3 && <button type="button" onClick={ask} className="min-h-12 rounded-full border border-ink px-7 text-[15px]">{t("review")}</button>}
            </div>
            {s.known.length < 3 && <p className="mt-3 text-[14px] text-muted">{t("soon", { n: 3 - s.known.length })}</p>}
          </div>
        ) : <div className="mt-6"><p className="font-display text-2xl">{t("all")}</p><button type="button" onClick={ask} className="mt-4 min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg">{t("review")}</button></div>}
      </div>
    </div>
  );
}
