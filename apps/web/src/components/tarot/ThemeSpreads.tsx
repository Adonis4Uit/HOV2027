"use client";
// Ideas 47 and 60 (22/12): four spreads of four cards (love, work, new Moon, outfit). The cards lie face down and are turned one by one;
// each opens its reading beside its place. With the house's 22 arcana or the whole deck. Site (/tarot#themes) and HOV APP (Oracle).
import { CardName } from "@/components/matrix/CardName";
import { DeckBack } from "@/components/matrix/CardBack";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CardImage } from "@/components/matrix/CardImage";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { KeepReading } from "@/components/mine/KeepReading";
import { drawCards, useFullDeck } from "./useFullDeck";

const THEMES = ["love", "work", "moon", "outfit"] as const;
type Theme = (typeof THEMES)[number];
type Pos = { name: string; hint: string };

export function ThemeSpreads() {
  const t = useTranslations("ThemeSpreads");
  const locale = useLocale(), lang = pickLang(locale);
  const { arcanum, classic, load } = useFullDeck(lang);
  const whole = useFeature("cross78");
  const [theme, setTheme] = useState<Theme>("love");
  const [size, setSize] = useState<22 | 78>(22);
  const [cards, setCards] = useState<{ n: number; rev: boolean }[] | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const pos = Object.values(t.raw(`s.${theme}.p` as "s.love.p") as Record<string, Pos>);
  const reset = () => { setCards(null); setOpen([]); setFail(false); };
  const lay = async () => {
    let from: number = size;
    setFail(false);
    if (size === 78) { setBusy(true); const ok = await load(); setBusy(false); if (!ok) { from = 22; setFail(true); } }
    setOpen([]); setCards(drawCards(from, 4)); track(`spread.${theme}`);
  };
  const text = (c: { n: number; rev: boolean }) => { const a = arcanum(c.n); return c.rev ? a.shadow[lang] : a.style[lang]; };
  const done = !!cards && open.length === 4;
  const pdf = async () => {
    if (!cards) return;
    const { downloadPdf } = await import("@/lib/pdf/download");
    const body = [...cards.map((c, i) => { const a = arcanum(c.n); return `### ${i + 1}. ${pos[i]!.name} — ${a.full[lang]}${c.rev ? ` (${t("reversed")})` : ""}\n\n${pos[i]!.hint}\n\n${text(c)}\n\n${a.keywords[lang].join(" · ")}`; }), "---", t("note")].join("\n\n");
    await downloadPdf({ title: t(`s.${theme}.t`), kicker: "House of Venus · Tarot", subtitle: new Date().toLocaleString(locale, { dateStyle: "long", timeStyle: "short" }), body, lang, footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-${theme}` });
  };
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[14px] transition-colors", on ? "border-gold bg-gold/15" : "border-hairline hover:border-gold");
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div role="tablist" className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {THEMES.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === theme} onClick={() => { setTheme(k); reset(); }} className={cn("min-h-14 rounded-2xl border px-3 font-display text-xl transition-colors", k === theme ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t(`s.${k}.t`)}</button>
        ))}
      </div>
      <p className="mt-5 text-[15px] leading-relaxed">{t(`s.${theme}.d`)}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {whole && <div role="group" aria-label={t("deck")} className="flex flex-wrap gap-2">{([22, 78] as const).map((k) => <button key={k} type="button" aria-pressed={k === size} onClick={() => { setSize(k); reset(); }} className={chip(k === size)}>{t(k === 22 ? "d22" : "d78")}</button>)}</div>}
        <button type="button" disabled={busy} onClick={() => void lay()} className="min-h-12 rounded-full bg-ink px-7 text-[14px] text-bg transition-colors hover:bg-plum hover:text-white disabled:opacity-60">{busy ? t("wait") : cards ? t("again") : t("lay")}</button>
        {done && <button type="button" onClick={() => void pdf()} className={chip(false)}>PDF</button>}
      </div>
      {fail && <p role="status" className="mt-3 text-[14px]">{t("fail")}</p>}
      {cards && !open.length && <p className="mt-5 text-[14px] text-muted">{t("tap")}</p>}

      <ol className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {pos.map((p, i) => {
          const c = cards?.[i], up = open.includes(i), a = c ? arcanum(c.n) : null;
          return (
            <li key={`${theme}${i}`} className={cn("flex gap-4 rounded-[20px] border p-4 transition-colors xl:flex-col xl:p-5", up ? "border-gold/60" : "border-hairline")}>
              <div className="w-[112px] shrink-0 [perspective:900px] xl:mx-auto xl:w-[170px]">
                <div className={cn("grid transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none", !cards && "opacity-45")} style={{ transform: up ? "rotateY(180deg)" : "none" }}>
                  <button type="button" disabled={!c || up} onClick={() => setOpen((o) => [...o, i])} aria-label={t("turn", { n: i + 1 })} className={cn("relative col-start-1 row-start-1 block aspect-[2/3] w-full rounded-[10px] [backface-visibility:hidden]", c && !up && "animate-[hov-pop_.5s_backwards]")} style={{ animationDelay: `${i * 110}ms` }}><DeckBack mark={i + 1} /></button>
                  <div aria-hidden={!up} className={cn("col-start-1 row-start-1 [backface-visibility:hidden] [transform:rotateY(180deg)]", c?.rev && "[&>div]:rotate-180")}>{a && up && <div className="relative aspect-[2/3] overflow-hidden rounded-[10px] bg-[#F3EEE6] shadow-[0_16px_36px_-18px_rgba(0,0,0,.6)] ring-1 ring-[#C9A46A]/50"><CardImage src={a.image} alt={a.full[lang]} sizes="170px" fit={classic(a.n) ? "contain" : "cover"} /></div>}</div>
                </div>
              </div>
              <div className="min-w-0" aria-live="polite">
                <h3 className="font-display text-2xl leading-tight">{p.name}</h3>
                <p className="mt-1 text-[13px] leading-snug text-muted">{p.hint}</p>
                {a && c && up && (
                  <div className="mt-3 animate-[hov-fade-in_.6s_.25s_both]">
                    <p className="text-[14px] text-gold"><CardName t={a.full[lang]} />{c.rev ? ` · ${t("reversed")}` : ""}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed">{text(c)}</p>
                    <p className="mt-2 text-[13px] text-muted">{a.keywords[lang].join(" · ")}</p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {done && cards && <KeepReading className="mt-8" kind={`theme.${theme}`} cards={cards} pos={pos.map((p) => p.name)} />}
      <p className="mt-5 text-[13px] text-muted">{t("note")}</p>
    </div>
  );
}
