"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { KeepReading } from "@/components/mine/KeepReading";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { downloadPdf } from "@/lib/pdf/download";
import type { Room, Spread } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import type { RoomCfg } from "@/lib/tarot-rooms";
import { type Drawn, type Reading, ROOM_BTN, ROOM_GHOST } from "./kit";
import { Board } from "./RoomTable";

const H = "font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05] text-balance";
const P = "text-[17.5px] leading-[1.7] text-[#F3E9DD]/90";

/** The finished reading: the table stays beside the text, and the card being read lights up. */
export function RoomReading({ room, r, spread, drawn, q, cfg, back, ratio, contain, app, signs, onAgain, onSame, below }: { room: Room; r: Reading; spread: Spread; drawn: Drawn[]; q: string; cfg: RoomCfg; back?: string | null; ratio: number; contain: boolean; app?: boolean; signs: Record<string, string>; onAgain: () => void; onSame: () => void; below?: React.ReactNode }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), couture = room === "couture", refs = useRef<(HTMLElement | null)[]>([]), [at, setAt] = useState<number | null>(null), [bridge, setBridge] = useState(false), [busy, setBusy] = useState(false), n = r.cards.length;
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-35% 0px -50% 0px" });
    refs.current.forEach((e) => e && io.observe(e));
    return () => io.disconnect();
  }, [r]);
  const go = (i: number) => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" });
  const swatches = (p: string[], big?: boolean) => <span className="flex flex-wrap gap-2">{p.map((c) => <span key={c} className={cn("rounded-full ring-1 ring-white/25", big ? "h-11 w-11" : "h-7 w-7")} style={{ background: c }} />)}</span>;
  const pdf = async () => {
    setBusy(true);
    const L: string[] = [r.open]; if (r.answer) L.push(r.answer.text);
    for (const c of r.cards) L.push(`## ${c.pos}: ${c.name}${c.rev ? ` (${t("reversed")})` : ""}`, couture ? c.style : `${c.text} ${c.here}`.trim(), ...(c.life ?? []).map((x, j) => `${t(`on.${(["love", "work", "money"] as const)[j]!}`)} ${x}`), ...(couture ? [`${t("shadow")}: ${c.shadow}`, c.fabric] : [c.on].filter(Boolean)), c.tip);
    if (r.pairs.length || r.crossings.length) L.push(`## ${t("together")}`, ...r.pairs.map((p) => `${p.a} + ${p.b}: ${p.text}`), ...r.crossings.map((c) => c.text));
    if (r.synthesis) L.push(`## ${t("synthesis")}: ${r.synthesis.name}`, r.synthesis.text);
    if (r.more) L.push(`## ${r.more.title}`, ...r.more.rows.map((m) => `${m.title ? `${m.title}: ` : ""}${m.text}`));
    if (!couture && r.steps.length) L.push(`## ${t("steps")}`, ...r.steps);
    if (bridge) L.push(`## ${t(couture ? "toLife" : "toStyle")}`, ...r.cards.map((c) => `${c.name}: ${couture ? c.text : c.style}`));
    await downloadPdf({ title: r.spread.name, kicker: `House of Venus · ${t(`${room}.name`)}`, subtitle: q || new Date().toLocaleDateString(lang), body: L.filter(Boolean).join("\n\n"), footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-tarot-${spread.id}` }).catch(() => {});
    setBusy(false);
  };
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 pb-28 sm:px-8 lg:pt-14">
      <header className="max-w-3xl">
        <p className="text-[16px] text-[#E3C98F]">{r.spread.name}{!couture && r.topic !== "general" ? ` · ${t(`topics.${r.topic}`)}` : ""}</p>
        <h2 className="mt-2 font-display text-[clamp(2.2rem,6vw,3.9rem)] leading-[1.02] text-balance">{q || t(`${room}.done`)}</h2>
        <p className="mt-5 text-[19px] leading-relaxed text-white/90">{r.open}</p>
        {r.answer && <p className="mt-6 border-l-2 border-[#C9A46A] pl-5 font-display text-[clamp(1.4rem,3.6vw,1.9rem)] leading-snug">{r.answer.text}</p>}
      </header>

      <div className={cn("mt-12 grid gap-12 lg:gap-16", n > 1 && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
        {n > 1 && <div className="lg:sticky lg:top-6 lg:self-start"><Board spread={spread} drawn={drawn} open={spread.pos.map(() => true)} reading={r} back={back} ratio={ratio} contain={contain} onTurn={go} active={at} max={150} className={cn("w-full", n > 7 ? "h-[clamp(400px,62vw,620px)]" : "h-[clamp(200px,46vw,460px)]")} /></div>}
        <ol className="min-w-0 space-y-12">
          {r.cards.map((c, i) => (
            <li key={i} ref={(e) => { refs.current[i] = e; }} data-i={i} className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-5 gap-y-4 border-t border-white/15 pt-7 sm:grid-cols-[148px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8">
              <span className={cn("relative block w-full self-start overflow-hidden rounded-[9px] sm:row-span-2 bg-[#F3EEE6] shadow-[0_22px_44px_-20px_rgba(0,0,0,.85)]", c.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={c.img} alt={c.name} sizes="(min-width: 640px) 148px, 92px" fit={contain ? "contain" : "cover"} /></span>
              <div className="min-w-0">
                <p className="text-[16px] leading-snug text-[#E3C98F]">{n > 1 ? `${i + 1}. ` : ""}{c.pos}<span className="text-white/65"> · {c.hint}</span></p>
                <h3 className="mt-1.5 font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-tight">{c.name}{c.rev && <span className="text-[0.62em] text-white/70"> · {t("reversed")}</span>}</h3>
                {c.sub && <p className="mt-0.5 text-[16px] text-white/65">{c.sub}</p>}
                <p className="mt-2 text-[15.5px] text-white/70">{c.kw.join(", ")}</p>
              </div>
              <div className="col-span-2 space-y-3.5 sm:col-span-1 sm:col-start-2">
                {couture ? <>
                  <p className={cn(P, "font-display text-[1.45rem] leading-snug")}>{c.style}</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">{swatches(c.palette)}<span className="text-[16.5px] text-white/85">{c.fabric}</span></div>
                  <p className={P}><span className="text-[#E3C98F]">{t("shadow")}:</span> {c.shadow}</p>
                </> : <>
                  <p className={P}>{c.text} {c.here}</p>
                  {c.life && <dl className="space-y-2.5 border-l border-white/20 pl-5">{(["love", "work", "money"] as const).map((k, j) => <div key={k}><dt className="inline text-[16.5px] text-[#E3C98F]">{t(`on.${k}`)}</dt> <dd className="inline text-[16.5px] leading-relaxed text-white/85">{c.life![j]}</dd></div>)}</dl>}
                  {c.on && <p className={P}><span className="text-[#E3C98F]">{t(`on.${r.topic}`)}</span> {c.on}</p>}
                </>}
                {(i === r.ally || i === r.obstacle) && <p className="text-[16px] text-white/75"><Icon name={i === r.ally ? "star" : "moon"} className="mr-2 inline h-4 w-4 text-[#C9A46A]" />{t(i === r.ally ? "ally" : "obstacle")}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {((cfg.cross && r.crossings.length > 0) || (cfg.pairs && r.pairs.length > 0) || (cfg.synthesis && r.synthesis)) && (
        <section className="mt-20 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
          <div className="min-w-0">
            <h2 className={H}>{t("together")}</h2>
            {cfg.pairs && r.pairs.map((p) => <p key={p.a + p.b} className={cn(P, "mt-6")}><span className="font-display text-[1.35rem] text-[#F0D9A4]">{p.a} + {p.b}.</span> {p.text}</p>)}
            {cfg.cross && r.crossings.map((c, i) => <p key={i} className={cn(P, "mt-5")}>{c.text}</p>)}
            {cfg.time && !couture && n >= 3 && <p className={cn(P, "mt-5")}><span className="text-[#E3C98F]">{t("time")}</span> {r.time}.</p>}
          </div>
          {cfg.synthesis && r.synthesis && (
            <div className="self-start rounded-[22px] bg-black/28 p-6 sm:p-7">
              <p className="text-[16px] text-[#E3C98F]">{t("synthesis")}</p>
              <div className="mt-4 grid grid-cols-[84px_minmax(0,1fr)] gap-5">
                <span className="relative block w-full self-start overflow-hidden rounded-[8px] bg-[#F3EEE6]" style={{ aspectRatio: ratio }}><CardImage src={r.synthesis.img} alt="" sizes="84px" fit={contain ? "contain" : "cover"} /></span>
                <div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight">{r.synthesis.name}</h3><p className="mt-2 text-[16.5px] leading-relaxed text-white/85">{r.synthesis.text}</p></div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-white/65">{t("synthesisHow")}</p>
            </div>
          )}
        </section>
      )}

      {r.more && (
        <section className="mt-20 max-w-3xl">
          <h2 className={H}>{r.more.title}</h2>
          <div className="mt-6 space-y-7">{r.more.rows.map((m) => <div key={m.title + m.text}>{m.title && <h3 className="font-display text-[1.5rem] leading-tight text-[#E3C98F]">{m.title}</h3>}<p className={cn(P, "mt-2")}>{m.text}</p></div>)}</div>
        </section>
      )}
      {cfg.steps && !couture && r.steps.length > 0 && (
        <section className="mt-20 max-w-3xl">
          <h2 className={H}>{t("steps")}</h2>
          <ul className="mt-6 space-y-4">{r.steps.map((s) => <li key={s} className={cn(P, "flex gap-4")}><Icon name="check" className="mt-1.5 h-4.5 w-4.5 shrink-0 text-[#C9A46A]" />{s}</li>)}</ul>
        </section>
      )}
      {couture && (
        <section className="mt-20 max-w-3xl">
          <h2 className={H}>{t("lookTitle")}</h2>
          <p className={cn(P, "mt-5")}>{r.look.words.join(", ")}</p>
          <div className="mt-6">{swatches(r.look.palette, true)}</div>
          <p className={cn(P, "mt-6")}>{r.look.fabrics.join("; ")}</p>
          <Shop sign={r.look.sign} signs={signs} app={app} />
        </section>
      )}

      {cfg.bridge && (
        <section className="mt-20 rounded-[26px] border border-[#C9A46A]/45 bg-[linear-gradient(140deg,rgba(201,164,106,.16),rgba(0,0,0,.2))] p-6 sm:p-10">
          <h2 className={H}>{t(couture ? "toLife" : "toStyle")}</h2>
          <p className={cn(P, "mt-4 max-w-2xl")}>{t(couture ? "toLifeText" : "toStyleText")}</p>
          {!bridge ? <button type="button" onClick={() => setBridge(true)} className={cn(ROOM_BTN, "mt-7")}>{t(couture ? "toLifeBtn" : "toStyleBtn")}</button> : (
            <div className="hov-rise mt-8">
              {!couture && <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4">{swatches(r.look.palette, true)}<span className="text-[17px] text-white/85">{r.look.fabrics.join("; ")}</span></div>}
              <ul className="divide-y divide-white/15 border-y border-white/15">{r.cards.map((c, i) => <li key={i} className="grid gap-1.5 py-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8"><p className="text-[16px] text-[#E3C98F]">{c.pos}<span className="block font-display text-[1.3rem] leading-tight text-[#F3E9DD]">{c.name}</span></p><p className={P}>{couture ? c.text : c.style}</p></li>)}</ul>
              {!couture && <><p className={cn(P, "mt-6")}><span className="text-[#E3C98F]">{t("shadow")}:</span> {r.look.avoid}</p><Shop sign={r.look.sign} signs={signs} app={app} /></>}
            </div>
          )}
        </section>
      )}

      {below}
      <KeepReading dark kind={`room.${spread.id}`} question={q || undefined} cards={drawn.map((c) => (c.rev ? { n: c.n, rev: true } : { n: c.n }))} pos={r.cards.map((c) => c.pos)} className="mt-14" />
      <div className="mt-12 flex flex-wrap gap-3">
        <button type="button" onClick={onAgain} className={ROOM_BTN}>{t("again")}</button>
        <button type="button" onClick={onSame} className={ROOM_GHOST}>{t("same")}</button>
        <button type="button" disabled={busy} onClick={() => void pdf()} className={ROOM_GHOST}><Icon name="journal" className="h-4 w-4" />{t(busy ? "pdfBusy" : "pdf")}</button>
      </div>
      <p className="mt-10 max-w-2xl text-[15px] leading-relaxed text-white/60">{t("note")}</p>
    </div>
  );
}

function Shop({ sign, signs, app }: { sign: string | null; signs: Record<string, string>; app?: boolean }) {
  const t = useTranslations("TarotRoom");
  if (!sign) return null;
  return <Link href={`/shop?venus=${sign}`} target={app ? "_blank" : undefined} className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[17px] underline decoration-[#C9A46A] underline-offset-[7px] hover:text-[#F0D9A4]">{t("shop", { sign: signs[sign] ?? sign })}<Icon name="arrow" className="h-4 w-4" /></Link>;
}
