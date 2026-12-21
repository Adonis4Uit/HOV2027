"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { CardSheet } from "@/components/matrix/ArcanaRibbon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { OracleLantern } from "./OracleLantern";
import { cn } from "@/lib/cn";
import { ARCANA, pickLang } from "@/lib/tarot";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

// Yes, maybe or no, by arcanum (classic yes/no tarot reading), 1–22.
const YN: Record<number, "yes" | "maybe" | "no"> = { 1: "yes", 2: "maybe", 3: "yes", 4: "yes", 5: "maybe", 6: "yes", 7: "yes", 8: "yes", 9: "maybe", 10: "yes", 11: "maybe", 12: "no", 13: "no", 14: "maybe", 15: "no", 16: "no", 17: "yes", 18: "no", 19: "yes", 20: "maybe", 21: "yes", 22: "maybe" };
const HISTORY = "hov.yesno";

/** Ask a question, draw one card: yes, maybe or no, with the card's style advice. The last draws stay in this browser. */
export function YesNo({ cover }: { cover?: string }) {
  const t = useTranslations("YesNo");
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const lantern = useFeature("oracleLantern");
  const [q, setQ] = useState("");
  const [draw, setDraw] = useState<{ n: number; rev: boolean; q: string } | null>(null);
  const [flip, setFlip] = useState(false);
  const [hist, setHist] = useState<{ n: number; rev: boolean; q: string; at: number }[]>([]);
  useEffect(() => {
    try {
      setHist(JSON.parse(localStorage.getItem(HISTORY) ?? "[]"));
    } catch { /* storage blocked */ }
  }, []);
  const go = () => {
    const n = 1 + Math.floor(Math.random() * 22);
    const rev = Math.random() < 0.3;
    setFlip(false);
    setDraw({ n, rev, q: q.trim() });
    setTimeout(() => setFlip(true), 650);
    const next = [{ n, rev, q: q.trim(), at: Date.now() }, ...hist].slice(0, 6);
    setHist(next);
    try {
      localStorage.setItem(HISTORY, JSON.stringify(next));
    } catch { /* storage blocked */ }
  };
  const ans = draw ? (draw.rev && YN[draw.n] === "yes" ? "maybe" : draw.rev && YN[draw.n] === "maybe" ? "no" : YN[draw.n]!) : null;
  const a = draw ? arcanum(draw.n) : null;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA]">
      {cover && <Image src={cover} alt="" fill sizes="100vw" className="object-cover opacity-30" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/85 to-[#0C0B0D]/50" />
      {lantern && <OracleLantern lit={!!draw || q.trim().length > 0} smoke={!!draw && flip} key={draw ? `s${hist[0]?.at}` : "l"} className="absolute top-0 right-5 z-10 w-16 sm:w-20 lg:right-[min(300px,26%)] lg:w-24" />}
      <div className="relative grid items-center gap-10 p-7 md:p-12 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h2 className="mt-3 pr-20 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/75">{t("lead")}</p>
          <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-8 flex max-w-lg flex-col gap-3 sm:flex-row">
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={140} placeholder={t("ph")} className="h-12 flex-1 border-b border-[#EDE6DA]/40 bg-transparent text-[15px] placeholder:text-[#EDE6DA]/40 focus:border-[#C9A46A] focus:outline-none" />
            <button type="submit" className="h-12 bg-[#EDE6DA] px-7 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase transition-transform hover:scale-[1.03]">{draw ? t("again") : t("draw")}</button>
          </form>
          {draw && flip && a && (
            <div className="mt-8 max-w-lg animate-[hov-fade-in_.5s_both]">
              <p key={hist[0]?.at} className={cn("font-display text-[clamp(2.6rem,6vw,4.4rem)] leading-none text-[#C9A46A]", lantern && "hov-smoke")}>{t(`a.${ans}` as "a.yes")}</p>
              {draw.q && <p className="mt-2 text-sm text-[#EDE6DA]/60 italic">“{draw.q}”</p>}
              <p className="mt-4 text-[15px] leading-relaxed"><strong className="font-normal text-[#C9A46A]">{a.mark ?? a.numeral} · {a.title[lang]}{draw.rev ? ` · ${t("reversed")}` : ""}</strong> — {draw.rev ? a.shadow[lang] : a.style[lang]}</p>
            </div>
          )}
          {hist.length > 1 && (
            <div className="mt-10">
              <p className="text-[10px] tracking-[0.24em] text-[#EDE6DA]/50 uppercase">{t("history")}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {hist.slice(1).map((h) => (
                  <li key={h.at} className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-[#EDE6DA]/70">{ARCANA[h.n - 1]?.numeral} · {arcanum(h.n).title[lang]}{h.q ? ` — ${h.q.slice(0, 24)}` : ""}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="mx-auto w-[min(60vw,240px)] [perspective:1000px]">
          <div className={cn("relative aspect-[2/3] transition-transform duration-700 [transform-style:preserve-3d]", flip && "[transform:rotateY(180deg)]", draw && !flip && "animate-[hov-pop_.6s_ease-out]")}>
            <div className="absolute inset-0 flex items-center justify-center rounded-[12px] border border-[#C9A46A]/60 bg-[radial-gradient(circle_at_50%_40%,#3A1525,#0C0B0D)] [backface-visibility:hidden]">
              <span className="font-display text-6xl text-[#C9A46A]">♀</span>
            </div>
            <div className={cn("absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]", draw?.rev && "[&>div]:rotate-180")}>
              {a && <ArcanumCard a={a} lang={lang} sizes="240px" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** All 22 arcana in a searchable grid; each opens its full sheet. */
export function ArcanaGrid() {
  const t = useTranslations("ArcanaGrid");
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ARCANA.map((x) => arcanum(x.n)).filter((a) => !s || [a.title[lang], a.name[lang], a.numeral, ...a.keywords[lang], a.style[lang]].join(" ").toLowerCase().includes(s));
  }, [q, arcanum, lang]);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        </div>
        <label className="flex w-full max-w-xs items-center gap-2 border-b border-hairline focus-within:border-gold">
          <Icon name="search" className="h-4 w-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} className="h-11 w-full bg-transparent text-sm focus:outline-none" />
        </label>
      </div>
      <ul className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {list.map((a, i) => (
          <li key={a.n} style={{ animation: `hov-card .6s ${Math.min(i, 16) * 30}ms both` }}>
            <button type="button" onClick={() => setOpen(ARCANA.findIndex((x) => x.n === a.n))} className="group block w-full text-left">
              <span className="block transition-transform duration-500 group-hover:-translate-y-1.5">
                <ArcanumCard a={a} lang={lang} sizes="160px" />
              </span>
              <span className="mt-2 block truncate text-center text-[11px] tracking-[0.06em]">{a.title[lang]}</span>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-8 text-sm text-muted">{t("none")}</p>}
      {open !== null && typeof document !== "undefined" && createPortal(<CardSheet n={open} lang={lang} onClose={() => setOpen(null)} onMove={(d) => setOpen((o) => (o === null ? o : (o + d + 22) % 22))} />, document.body)}
    </div>
  );
}

/** One card for the week per Venus sign (the same all week, new on Monday). */
export function CardOfWeek({ signs }: { signs: Record<string, string> }) {
  const t = useTranslations("CardOfWeek");
  const { arcanum } = useOracle();
  const { profile } = useAuth();
  const lang = pickLang(useLocale());
  const [sign, setSign] = useState<Sign>("libra");
  const [week, setWeek] = useState(0);
  useEffect(() => {
    const d = new Date();
    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    setWeek(Math.floor(monday.getTime() / 604_800_000));
    if (profile?.venus_sign && (SIGNS as readonly string[]).includes(profile.venus_sign)) setSign(profile.venus_sign as Sign);
  }, [profile?.venus_sign]);
  const n = ((week * 7 + SIGNS.indexOf(sign) * 5) % 22) + 1;
  const a = arcanum(n);
  return (
    <div className="grid items-center gap-10 rounded-3xl border border-hairline p-7 md:grid-cols-[minmax(0,1fr)_260px] md:p-12">
      <div className="min-w-0">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
        <div className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-2">
          {SIGNS.map((s) => (
            <button key={s} type="button" onClick={() => setSign(s)} aria-pressed={sign === s} className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase transition-colors", sign === s ? "border-gold bg-ink text-bg" : "border-hairline text-muted hover:border-ink")}>
              <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5" /> {signs[s]}
            </button>
          ))}
        </div>
        <p key={`${sign}${n}`} className="mt-6 animate-[hov-fade-in_.5s_both] font-display text-2xl">{a.numeral} · {a.title[lang]}</p>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed">{a.style[lang]}</p>
        <p className="mt-2 max-w-xl text-sm text-muted italic">{t("avoid")}: {a.shadow[lang]}</p>
      </div>
      <div key={`${sign}${n}c`} className="mx-auto w-full max-w-[260px] animate-[hov-fade-in_.6s_both]"><ArcanumCard a={a} lang={lang} sizes="260px" /></div>
    </div>
  );
}
