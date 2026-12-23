"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/cn";
import { ARCANUM_SKY, deckRatio, isClassic } from "@/lib/decks";
import { CardImage } from "./CardImage";
import { pickLang, placeholderFor, type Arcanum } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";

type SpreadKey = "one" | "three" | "five";
const SPREADS: Record<SpreadKey, number> = { one: 1, three: 3, five: 5 };
type Phase = "idle" | "shuffling" | "picking" | "revealing" | "done";

function shuffled(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** The back of every card: the deck's own, or the house back (gold frame, Venus, stars). */
/**
 * The back of a card. A back address ending in «#logo» also gets the official House of Venus logo (the file of the
 * brand, never redrawn) in gold on two small dark plates, top and bottom, upside down at the top so it reads both ways.
 */
export function CardBack({ src, className }: { src?: string | null; className?: string }) {
  const logo = !!src && src.endsWith("#logo");
  const url = logo ? src!.slice(0, -5) : src;
  return (
    <span className={cn("absolute inset-0 overflow-hidden rounded-[9px] bg-[#1A1320] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)] [container-type:inline-size]", className)}>
      {url ? (
        <>
          <Image src={url} alt="" fill sizes="(min-width: 768px) 260px, 160px" className="object-cover" />
          {logo && ["top-[7%] rotate-180", "bottom-[7%]"].map((pos) => (
            <span key={pos} aria-hidden className={cn("absolute left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full bg-black/55 px-[6cqw] py-[1.8cqw] text-[#E3C98F] ring-1 ring-[#C6A15B]/45", pos)}>
              <Logo className="h-[5.5cqw] w-auto" />
            </span>
          ))}
        </>
      ) : (
        <>
          <span className="absolute inset-0 opacity-60 [background:radial-gradient(circle_at_50%_40%,#4A2238_0%,transparent_60%),radial-gradient(1px_1px_at_20%_30%,#E3C98F,transparent),radial-gradient(1px_1px_at_70%_20%,#E3C98F,transparent),radial-gradient(1px_1px_at_40%_80%,#E3C98F,transparent),radial-gradient(1px_1px_at_85%_65%,#E3C98F,transparent)]" />
          <span className="absolute inset-[7%] rounded-[5px] border border-[#C6A15B]/70" />
          <span className="absolute inset-[11%] rounded-[3px] border border-[#C6A15B]/30" />
          <span className="absolute inset-0 grid place-items-center">
            <Icon name="venus" className="h-[28%] w-[28%] text-[#C6A15B]" />
          </span>
        </>
      )}
    </span>
  );
}

function Flip({ a, back, flipped, lang, onOpen, delay = 0, ratio = 2 / 3, classic = false }: { a: Arcanum | null; back?: string | null; flipped: boolean; lang: "en" | "pl" | "it"; onOpen?: () => void; delay?: number; ratio?: number; classic?: boolean }) {
  return (
    <button type="button" onClick={onOpen} disabled={!flipped} style={{ aspectRatio: ratio }} className="group relative w-full [perspective:1200px]" aria-label={a && flipped ? a.title[lang] : undefined}>
      <span
        className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d]"
        style={{ transform: flipped ? "rotateY(180deg)" : "none", transitionDelay: `${delay}ms` }}
      >
        <span className="absolute inset-0 [backface-visibility:hidden]"><CardBack src={back} /></span>
        <span className="absolute inset-0 overflow-hidden rounded-[9px] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          {a && <CardImage src={a.image} alt={a.title[lang]} sizes="(min-width: 768px) 260px, 40vw" fit={classic ? "contain" : "cover"} className={classic ? "bg-[#F3EEE6]" : undefined} />}
          <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100 [background:linear-gradient(115deg,transparent_35%,rgba(255,236,190,0.45)_50%,transparent_65%)]" />
        </span>
      </span>
    </button>
  );
}

/**
 * A full reading: choose the deck and the spread, shuffle, pick face-down cards from a fan,
 * reveal them one by one, then read the cards together as a look, with a way into the shop.
 */
export function TarotReading({ onOpen, signs, gate, after }: { onOpen: (a: Arcanum) => void; signs: Record<string, string>; /** Shown under a finished reading (the app adds the deep reading). */ after?: (r: { spread: SpreadKey; cards: Arcanum[]; positions: string[] }) => React.ReactNode; /** Asked before a spread is dealt (the app charges credits for the large one). */ gate?: (spread: "one" | "three" | "five") => Promise<boolean> }) {
  const t = useTranslations("Tarot");
  const lang = pickLang(useLocale());
  const { arcana, decks, deck, setDeck, old } = useOracle();
  const [spread, setSpread] = useState<SpreadKey>("three");
  const [phase, setPhase] = useState<Phase>("idle");
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: 22 }, (_, i) => i));
  const [picked, setPicked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(0);
  const result = useRef<HTMLDivElement>(null);
  const need = SPREADS[spread];
  const positions = t.raw(`positions.${spread}`) as string[];
  const cards = picked.map((i) => arcana[i]!);

  const start = async () => {
    if (gate && !(await gate(spread))) return;
    setPicked([]);
    setRevealed(0);
    setPhase("shuffling");
    setOrder(shuffled(22));
    setTimeout(() => setPhase("picking"), 1600);
  };

  const pick = (i: number) => {
    if (phase !== "picking" || picked.includes(i) || picked.length >= need) return;
    const next = [...picked, i];
    setPicked(next);
    if (next.length === need) setTimeout(() => setPhase("revealing"), 500);
  };

  useEffect(() => {
    if (phase !== "revealing") return;
    if (revealed >= need) {
      const id = setTimeout(() => {
        setPhase("done");
        result.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 900);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setRevealed((r) => r + 1), revealed === 0 ? 300 : 750);
    return () => clearTimeout(id);
  }, [phase, revealed, need]);

  // The reading as one look: the shared palette, the strongest words, and a sign to shop by.
  const look = useMemo(() => {
    const palette = [...new Set(cards.flatMap((c) => c.palette))].slice(0, 7);
    const words = [...new Set(cards.flatMap((c) => c.keywords[lang]))].slice(0, 6);
    const sky = cards.map((c) => ARCANUM_SKY[c.n]).find((s) => s?.sign);
    return { palette, words, sign: sky?.sign };
  }, [cards, lang]);

  const busy = phase === "shuffling" || phase === "revealing";

  return (
    <section id="table" className="relative scroll-mt-28 overflow-hidden bg-[#0E0B10] text-[#EDE6DA]">
      {/* Starfield and the slow halo behind the table. */}
      <div className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(ellipse_at_50%_0%,rgba(110,35,64,0.55),transparent_60%),radial-gradient(1px_1px_at_10%_20%,#E3C98F,transparent),radial-gradient(1px_1px_at_30%_70%,#E3C98F,transparent),radial-gradient(1.5px_1.5px_at_55%_35%,#fff,transparent),radial-gradient(1px_1px_at_80%_15%,#E3C98F,transparent),radial-gradient(1px_1px_at_90%_80%,#fff,transparent),radial-gradient(1px_1px_at_65%_88%,#E3C98F,transparent)]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 animate-[spin_120s_linear_infinite] rounded-full border border-[#C6A15B]/10" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 animate-[spin_90s_linear_infinite_reverse] rounded-full border border-dashed border-[#C6A15B]/10" />

      <div className="relative mx-auto max-w-[1200px] hov-x py-20 md:py-28">
        <p className="text-center text-[11px] tracking-[0.32em] text-[#C6A15B] uppercase">{t("readingKicker")}</p>
        <h2 className="mx-auto mt-4 max-w-3xl text-center font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[1]">{t("readingTitle")}</h2>

        {/* Deck and spread */}
        <div className="mx-auto mt-14 flex max-w-5xl flex-col items-center gap-12">
          {decks.length > 1 && (
            <div className="w-full text-center">
              <p className="mb-6 text-[10px] tracking-[0.32em] text-[#C6A15B] uppercase">{t("chooseDeck")}</p>
              <p className="-mt-3 mb-6 text-[13px] text-white/60">{t(old ? "pickHere" : "readHere")}</p>
              <div className="flex flex-wrap items-end justify-center gap-6 md:gap-10">
                {decks.map((d) => {
                  const on = deck?.slug === d.slug;
                  return (
                    <button key={d.slug} type="button" disabled={busy} onClick={() => setDeck(d.slug)} className={cn("group flex w-28 flex-col items-center transition duration-500 md:w-36", on ? "opacity-100" : "opacity-55 hover:opacity-95")}>
                      <span style={{ aspectRatio: deckRatio(d) }} className={cn("relative block w-full overflow-hidden rounded-[8px] bg-[#1A1320] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.8)] ring-2 transition duration-500 group-hover:-translate-y-1.5", on ? "-translate-y-2 ring-[#C6A15B] shadow-[0_24px_50px_-16px_rgba(198,161,91,0.55)]" : "ring-white/5")}>
                        {d.cover ? <CardImage src={d.cover} alt="" sizes="144px" fit={isClassic(d) ? "contain" : "cover"} className={isClassic(d) ? "bg-[#F3EEE6]" : undefined} /> : <CardBack src={d.back} />}
                      </span>
                      <span className={cn("mt-3 block w-full text-center text-[11px] leading-tight transition-colors", on ? "text-[#E3C98F]" : "text-white/70")}>{d.name[lang] || d.name.en}</span>
                      <span className={cn("mt-1 h-px bg-[#C6A15B] transition-all duration-500", on ? "w-8" : "w-0")} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="w-full max-w-2xl text-center">
            <p className="mb-6 text-[10px] tracking-[0.32em] text-[#C6A15B] uppercase">{t("chooseSpread")}</p>
            <div className="grid grid-cols-3 gap-3">
              {(Object.keys(SPREADS) as SpreadKey[]).map((k) => (
                <button key={k} type="button" disabled={busy} onClick={() => { setSpread(k); setPhase("idle"); setPicked([]); setRevealed(0); }} className={cn("flex flex-col items-center gap-4 border px-2 py-5 transition duration-500", spread === k ? "border-[#C6A15B] bg-[#C6A15B]/10 shadow-[0_0_40px_-12px_rgba(198,161,91,0.5)]" : "border-white/15 hover:border-white/40")}>
                  <SpreadIcon n={SPREADS[k]} on={spread === k} />
                  <span className="text-[10px] tracking-[0.18em] uppercase">{t(`spreads.${k}`)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="relative mx-auto mt-14 min-h-[300px]">
          {(phase === "idle" || phase === "shuffling") && (
            <div className="flex flex-col items-center">
              {/* Idea 3D n. 8: on «shuffle» the cards fly up and turn in 3D, then fall back onto the deck. */}
              <div className="relative h-[210px] w-[140px] [perspective:900px] [transform-style:preserve-3d]">
                {Array.from({ length: 9 }).map((_, i) => (
                  <span
                    key={i}
                    className={cn("absolute inset-0 [transform-style:preserve-3d]", phase === "shuffling" && "hov-fly3d")}
                    style={{
                      transform: `translate(${(i - 4) * 1.5}px, ${-i * 1.5}px) rotate(${(i - 4) * 1.2}deg)`,
                      animationDelay: `${i * 55}ms`,
                      ["--fx" as string]: `${(i % 2 ? 1 : -1) * (60 + ((i * 37) % 90))}px`,
                      ["--fy" as string]: `${-80 - ((i * 53) % 120)}px`,
                      ["--fz" as string]: `${60 + ((i * 29) % 140)}px`,
                      ["--fr" as string]: `${(i % 3 - 1) * 200 + 160}deg`,
                      ["--ft" as string]: `${(i % 2 ? -1 : 1) * (20 + i * 4)}deg`,
                    }}
                  >
                    <CardBack src={deck?.back} />
                  </span>
                ))}
              </div>
              <button type="button" onClick={start} disabled={phase === "shuffling"} className="mt-10 inline-flex h-12 items-center gap-3 border border-[#C6A15B] px-8 text-[11px] tracking-[0.28em] text-[#E3C98F] uppercase transition hover:bg-[#C6A15B] hover:text-[#111014] disabled:opacity-60">
                <Icon name="star" className={cn("h-4 w-4", phase === "shuffling" && "animate-spin")} /> {phase === "shuffling" ? t("shuffling") : t("shuffle")}
              </button>
              <p className="mt-4 max-w-sm text-center font-display text-lg text-white/60 italic">{t("intention")}</p>
            </div>
          )}

          {phase === "picking" && (
            <div>
              <p className="text-center font-display text-2xl italic">{t("pick", { n: need - picked.length })}</p>
              <div className="relative mx-auto mt-4 mb-14 h-[200px] max-w-[1200px] md:mb-28 md:h-[300px]">
                <div className="relative mx-auto h-full w-full">
                  {order.map((cardIdx, i) => {
                    const mid = (order.length - 1) / 2;
                    const angle = (i - mid) * 3.4;
                    const chosen = picked.includes(cardIdx);
                    return (
                      <button
                        key={cardIdx}
                        type="button"
                        onClick={() => pick(cardIdx)}
                        aria-label={t("pickCard", { n: i + 1 })}
                        className={cn("absolute bottom-0 left-1/2 h-[93px] w-[62px] origin-[50%_320%] transition-all duration-500 ease-out hover:-translate-y-4 md:h-[150px] md:w-[100px] md:origin-[50%_420%]", chosen && "pointer-events-none opacity-0")}
                        style={{ transform: `translateX(-50%) rotate(${angle}deg)`, transitionDelay: `${i * 18}ms`, animation: `hov-deal 0.6s ${i * 25}ms both` }}
                      >
                        <CardBack src={deck?.back} className="transition-shadow hover:shadow-[0_0_0_2px_#C6A15B,0_20px_40px_-10px_rgba(198,161,91,0.5)]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Chosen cards in their positions */}
          {(phase === "picking" || phase === "revealing" || phase === "done") && (
            <div className={cn("mx-auto mt-10 grid gap-4 sm:gap-6", need === 1 ? "max-w-[220px] grid-cols-1" : need === 3 ? "max-w-[700px] grid-cols-3" : "max-w-[1000px] grid-cols-3 sm:grid-cols-5")}>
              {Array.from({ length: need }).map((_, i) => {
                const a = cards[i] ?? null;
                return (
                  <div key={i} className="text-center">
                    <div className={cn("transition-all duration-700", a ? "translate-y-0 opacity-100" : "translate-y-3 opacity-30")}>
                      {a ? <Flip a={a} back={deck?.back} flipped={revealed > i} lang={lang} onOpen={() => onOpen(a)} ratio={deckRatio(deck)} classic={isClassic(deck)} /> : <span style={{ aspectRatio: deckRatio(deck) }} className="block rounded-[9px] border border-dashed border-white/20" />}
                    </div>
                    <p className="mt-3 text-[10px] tracking-[0.24em] text-[#C6A15B] uppercase">{positions[i]}</p>
                    {a && revealed > i && (
                      <>
                        <p className="mt-1 animate-[hov-fade_0.8s_both] font-display text-lg leading-tight">{a.title[lang]}</p>
                        <p className="mt-0.5 animate-[hov-fade_0.8s_both] font-mono text-[10px] tracking-[0.2em] text-white/50 uppercase">{a.mark ?? a.numeral}{a.title[lang] !== a.name[lang] ? ` · ${a.name[lang]}` : ""}</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* The reading */}
        {phase === "done" && (
          <div ref={result} className="mx-auto mt-16 max-w-4xl scroll-mt-24 animate-[hov-fade_1s_both] border-t border-white/15 pt-12">
            <div className="space-y-8">
              {cards.map((a, i) => (
                <div key={a.n} className="grid gap-4 md:grid-cols-[180px_1fr]">
                  <p className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase">{positions[i]} · {a.mark ?? a.numeral}<span className="mt-1 block tracking-[0.12em] text-white/60 normal-case">{a.title[lang]}</span></p>
                  <div>
                    <p className="font-display text-2xl leading-snug">{a.style[lang]}</p>
                    <p className="mt-2 text-sm text-white/55"><span className="text-[10px] tracking-[0.2em] uppercase">{t("shadow")}</span> · {a.shadow[lang]}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-14 grid gap-8 border border-[#C6A15B]/30 bg-white/[0.03] p-8 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <p className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase">{t("yourLook")}</p>
                <p className="mt-4 font-display text-3xl leading-tight italic">{look.words.join(" · ")}</p>
                <div className="mt-6 flex gap-2">
                  {look.palette.map((c, i) => <span key={c} className="h-10 w-10 animate-[hov-pop_0.5s_both] rounded-full ring-1 ring-white/20" style={{ background: c, animationDelay: `${i * 80}ms` }} />)}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {look.sign && (
                  <Link href={`/shop?venus=${look.sign}`} className="inline-flex h-12 items-center gap-3 bg-[#C6A15B] px-6 text-[11px] tracking-[0.24em] text-[#111014] uppercase">
                    <Icon name={ZODIAC_ICONS[look.sign as keyof typeof ZODIAC_ICONS] as IconName} className="h-4 w-4" /> {t("shopSign", { sign: signs[look.sign] ?? look.sign })}
                  </Link>
                )}
                <button type="button" onClick={start} className="inline-flex h-12 items-center justify-center gap-3 border border-white/30 px-6 text-[11px] tracking-[0.24em] uppercase hover:border-white">
                  <Icon name="star" className="h-4 w-4" /> {t("newReading")}
                </button>
              </div>
            </div>
            {after?.({ spread, cards, positions })}
          </div>
        )}
      </div>
    </section>
  );
}

/** Mini cards laid out as the spread: one, a row of three, or the five-card cross. */
function SpreadIcon({ n, on }: { n: number; on: boolean }) {
  const card = (k: number, style?: React.CSSProperties) => (
    <span key={k} style={style} className={cn("block h-7 w-[18px] rounded-[3px] border transition-all duration-500", on ? "border-[#E3C98F] bg-gradient-to-b from-[#C6A15B]/60 to-[#6E2340]/50" : "border-[#C6A15B]/60 bg-white/[0.03]")} />
  );
  if (n === 5)
    return (
      <span className="grid grid-cols-3 grid-rows-3 gap-0.5 [&>*]:h-4 [&>*]:w-[11px]">
        <span />{card(0)}<span />
        {card(1)}{card(2)}{card(3)}
        <span />{card(4)}<span />
      </span>
    );
  return <span className="flex h-[52px] items-center gap-1">{Array.from({ length: n }).map((_, k) => card(k, n === 3 ? { transform: `rotate(${(k - 1) * 8}deg) translateY(${Math.abs(k - 1) * 3}px)` } : undefined))}</span>;
}
